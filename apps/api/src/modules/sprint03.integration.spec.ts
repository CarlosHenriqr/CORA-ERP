import { PrismaClient, ProductType } from "@prisma/client";
import { AuditService } from "./audit/audit.service";
import { CurrentUser } from "./auth/current-user";
import { CatalogService } from "./catalog/catalog.service";
import { CompanyModulesService } from "./company-modules/company-modules.service";
import { CustomersService } from "./customers/customers.service";
import { LeadsService } from "./leads/leads.service";

const describeWithDatabase = process.env.DATABASE_URL
  ? describe
  : describe.skip;

describeWithDatabase("Sprint 03 real PostgreSQL acceptance", () => {
  const prisma = new PrismaClient();
  const audit = new AuditService(prisma as never);
  const customers = new CustomersService(prisma as never, audit);
  const catalog = new CatalogService(prisma as never, audit);
  const leads = new LeadsService(prisma as never, audit);
  const modules = new CompanyModulesService(prisma as never, audit);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const companyIds: string[] = [];
  const userIds: string[] = [];
  const roleIds: string[] = [];
  let userA: CurrentUser;
  let companyBId: string;

  beforeAll(async () => {
    const [companyA, companyB] = await Promise.all([
      prisma.company.create({ data: { legalName: `Sprint03 A ${suffix}` } }),
      prisma.company.create({ data: { legalName: `Sprint03 B ${suffix}` } }),
    ]);
    companyIds.push(companyA.id, companyB.id);
    companyBId = companyB.id;
    const [account, role] = await Promise.all([
      prisma.user.create({
        data: { name: "Responsável", email: `sprint03-${suffix}@cora.local` },
      }),
      prisma.role.create({
        data: { companyId: companyA.id, name: `Role ${suffix}` },
      }),
    ]);
    userIds.push(account.id);
    roleIds.push(role.id);
    await prisma.employeeProfile.create({
      data: { companyId: companyA.id, userId: account.id, roleId: role.id },
    });
    userA = {
      id: account.id,
      companyId: companyA.id,
      roleId: role.id,
      permissions: [
        "customers:create",
        "leads:create",
        "leads:update",
        "leads:convert",
        "products:create",
      ],
    };
  });

  afterAll(async () => {
    await prisma.leadActivity.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.lead.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.productUnitConversion.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.product.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.unitOfMeasure.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.supplierContact.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.supplier.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.customer.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.companyModule.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.auditLog.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.employeeProfile.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.role.deleteMany({ where: { id: { in: roleIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
    await prisma.$disconnect();
  });

  it("isolates customer access between companies", async () => {
    const customer = await customers.create(userA, {
      name: "Cliente A",
      creditLimit: 0,
    });
    await expect(customers.findOne(companyBId, customer.id)).rejects.toThrow(
      "Customer not found",
    );
  });

  it("preserves data while a module is disabled and re-enabled", async () => {
    const customer = await customers.create(userA, {
      name: "Cliente preservado",
      creditLimit: 0,
    });
    await modules.update(userA, ["CUSTOMERS", "CRM"]);
    await modules.update(userA, [], {}, ["CUSTOMERS"]);
    expect(await modules.getActiveCodes(userA.companyId)).toEqual(["CORE"]);
    expect(
      await prisma.customer.findUnique({ where: { id: customer.id } }),
    ).not.toBeNull();
    await modules.update(userA, ["CUSTOMERS", "CRM"]);
    expect(await customers.findOne(userA.companyId, customer.id)).toBeTruthy();
  });

  it("keeps independent module sets per company", async () => {
    await modules.update(userA, ["CUSTOMERS", "CRM"]);
    await prisma.companyModule.createMany({
      data: [
        { companyId: companyBId, code: "CORE", enabled: true },
        { companyId: companyBId, code: "CATALOG", enabled: true },
      ],
      skipDuplicates: true,
    });
    expect(await modules.getActiveCodes(userA.companyId)).toEqual([
      "CORE",
      "CUSTOMERS",
      "CRM",
    ]);
    expect(await modules.getActiveCodes(companyBId)).toEqual([
      "CORE",
      "CATALOG",
    ]);
  });

  it("converts a lead, creates a customer and preserves history", async () => {
    const lead = await leads.create(userA, {
      name: "Lead convertido",
      email: `lead-${suffix}@cora.local`,
      estimatedValue: 1200,
    });
    const result = await leads.convert(userA, lead.id, {});
    expect(result.convertedCustomer?.name).toBe("Lead convertido");
    expect(
      result.activities.some((activity) => activity.type === "CONVERSION"),
    ).toBe(true);
    expect(
      await prisma.lead.findUnique({ where: { id: lead.id } }),
    ).toMatchObject({ stage: "WON", active: true });
  });

  it("enforces codes per company but allows the same code in another company", async () => {
    await catalog.createProduct(userA, {
      name: "Serviço A",
      type: ProductType.SERVICE,
      internalCode: "SAME",
      costPrice: 0,
      salePrice: 100,
      minimumStock: 0,
    });
    await expect(
      catalog.createProduct(userA, {
        name: "Duplicado",
        type: ProductType.SERVICE,
        internalCode: "SAME",
        costPrice: 0,
        salePrice: 10,
        minimumStock: 0,
      }),
    ).rejects.toThrow("Product code or barcode already exists");
    await expect(
      prisma.product.create({
        data: {
          companyId: companyBId,
          name: "Serviço B",
          type: ProductType.SERVICE,
          internalCode: "SAME",
        },
      }),
    ).resolves.toBeTruthy();
  });
});
