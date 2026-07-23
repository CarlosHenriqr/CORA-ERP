import { BadRequestException } from "@nestjs/common";
import { CompanyModulesService } from "./company-modules.service";

describe("CompanyModulesService", () => {
  const prisma = {
    companyModule: {
      findMany: jest.fn(),
      upsert: jest.fn()
    },
    customer: { count: jest.fn() },
    lead: { count: jest.fn() },
    supplier: { count: jest.fn() },
    product: { count: jest.fn() },
    inventoryMovement: { count: jest.fn() },
    inventoryCount: { count: jest.fn() },
    sale: { count: jest.fn() },
    accountPayable: { count: jest.fn() },
    accountReceivable: { count: jest.fn() },
    cashRegister: { count: jest.fn() },
    clinicProfessional: { count: jest.fn() },
    clinicInsurance: { count: jest.fn() },
    clinicRoom: { count: jest.fn() },
    clinicAppointment: { count: jest.fn() },
    $transaction: jest.fn()
  };
  const auditService = { record: jest.fn() };
  const user = {
    id: "user-a",
    companyId: "company-a",
    roleId: "role-a",
    permissions: ["modules:update" as const]
  };
  let service: CompanyModulesService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.companyModule.findMany.mockResolvedValue([]);
    prisma.companyModule.upsert.mockResolvedValue({});
    for (const model of [
      prisma.customer,
      prisma.lead,
      prisma.supplier,
      prisma.product,
      prisma.inventoryMovement,
      prisma.inventoryCount,
      prisma.sale,
      prisma.accountPayable,
      prisma.accountReceivable,
      prisma.cashRegister,
      prisma.clinicProfessional,
      prisma.clinicInsurance,
      prisma.clinicRoom,
      prisma.clinicAppointment
    ]) {
      model.count.mockResolvedValue(0);
    }
    prisma.$transaction.mockImplementation((queries: Promise<unknown>[]) =>
      Promise.all(queries)
    );
    auditService.record.mockResolvedValue(undefined);
    service = new CompanyModulesService(prisma as never, auditService as never);
  });

  it("keeps CORE active even when no optional module is requested", async () => {
    const result = await service.update(user, []);

    expect(result.enabledModules).toEqual(["CORE"]);
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        companyId: "company-a",
        action: "company.modules.update",
        metadata: { enabledModules: ["CORE"], moduleConfigs: {} }
      })
    );
  });

  it("rejects a module when its dependency is disabled", async () => {
    await expect(service.update(user, ["SALES"])).rejects.toBeInstanceOf(
      BadRequestException
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("applies a valid preset", async () => {
    prisma.companyModule.findMany.mockResolvedValue(
      ["CORE", "CUSTOMERS", "CRM", "CATALOG", "SALES", "FINANCE", "REPORTS"].map(
        (code) => ({ code, enabled: true, config: {} })
      )
    );
    const result = await service.applyPreset(user, "SERVICOS");

    expect(result.enabledModules).toEqual([
      "CORE",
      "CUSTOMERS",
      "CRM",
      "CATALOG",
      "SALES",
      "FINANCE",
      "REPORTS"
    ]);
  });

  it("stores allowed module config and blocks clinical records config", async () => {
    prisma.companyModule.findMany.mockResolvedValue(
      ["CORE", "CUSTOMERS", "CATALOG", "SALES", "FINANCE", "CLINIC"].map(
        (code) => ({ code, enabled: true, config: code === "CLINIC" ? { clinicalRecords: false } : {} })
      )
    );
    await service.update(user, ["CUSTOMERS", "CATALOG", "SALES", "FINANCE", "CLINIC"], {
      SALES: { allowCreditSale: true, unknown: true },
      CLINIC: { scheduling: true, clinicalRecords: true }
    });

    expect(prisma.companyModule.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { companyId_code: { companyId: "company-a", code: "CLINIC" } },
        update: expect.objectContaining({
          config: expect.objectContaining({ scheduling: true, clinicalRecords: false })
        })
      })
    );
    expect(prisma.companyModule.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { companyId_code: { companyId: "company-a", code: "SALES" } },
        update: { enabled: true, config: { allowCreditSale: true } }
      })
    );
  });

  it("requires explicit confirmation before disabling a module with data", async () => {
    prisma.companyModule.findMany.mockResolvedValue([
      { code: "CORE", enabled: true, config: {} },
      { code: "CUSTOMERS", enabled: true, config: {} }
    ]);
    prisma.customer.count.mockResolvedValue(2);

    await expect(service.update(user, [])).rejects.toThrow(
      "Confirme a desativacao",
    );
    await service.update(user, [], {}, ["CUSTOMERS"]);

    expect(prisma.$transaction).toHaveBeenCalled();
  });
});
