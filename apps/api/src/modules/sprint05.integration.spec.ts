import { PrismaClient, ProductType } from "@prisma/client";
import { CurrentUser } from "./auth/current-user";
import { SalesService } from "./sales/sales.service";

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDatabase("Sprint 05 real PostgreSQL acceptance", () => {
  const prisma = new PrismaClient();
  const sales = new SalesService(prisma as never);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  let companyA: string; let companyB: string; let userA: CurrentUser; let userB: CurrentUser;
  let serviceId: string; let stockId: string; let raceId: string; let presentationId: string; let customerId: string;

  beforeAll(async () => {
    const [a, b] = await Promise.all([prisma.company.create({ data: { legalName: `Sale A ${suffix}` } }), prisma.company.create({ data: { legalName: `Sale B ${suffix}` } })]); companyA = a.id; companyB = b.id;
    const [ua, ub, ra, rb] = await Promise.all([
      prisma.user.create({ data: { name: "Operador A", email: `sale-a-${suffix}@cora.local` } }), prisma.user.create({ data: { name: "Operador B", email: `sale-b-${suffix}@cora.local` } }),
      prisma.role.create({ data: { companyId: companyA, name: `Sale A ${suffix}` } }), prisma.role.create({ data: { companyId: companyB, name: `Sale B ${suffix}` } }),
    ]);
    await prisma.employeeProfile.createMany({ data: [{ companyId: companyA, userId: ua.id, roleId: ra.id }, { companyId: companyB, userId: ub.id, roleId: rb.id }] });
    userA = { id: ua.id, companyId: companyA, roleId: ra.id, permissions: ["sales:create", "sales:read", "sales:cancel", "sales:discount"] };
    userB = { id: ub.id, companyId: companyB, roleId: rb.id, permissions: ["sales:create", "sales:read", "sales:cancel"] };
    await prisma.companyModule.createMany({ data: ["CUSTOMERS", "CATALOG", "INVENTORY", "SALES", "FINANCE"].flatMap((code) => [{ companyId: companyA, code }, { companyId: companyB, code }]) });
    const [service, stock, race, customer] = await Promise.all([
      prisma.product.create({ data: { companyId: companyA, name: "Consulta", type: ProductType.SERVICE, salePrice: "33.335", costPrice: "10" } }),
      prisma.product.create({ data: { companyId: companyA, name: "Caixa", type: ProductType.PRODUCT, salePrice: "12", costPrice: "4", stockQuantity: "12" } }),
      prisma.product.create({ data: { companyId: companyA, name: "Ãšltima unidade", type: ProductType.PRODUCT, salePrice: "8", stockQuantity: "1" } }),
      prisma.customer.create({ data: { companyId: companyA, name: "Cliente fiado", creditLimit: "200" } }),
    ]);
    serviceId = service.id; stockId = stock.id; raceId = race.id; customerId = customer.id;
    const presentation = await prisma.productUnitConversion.create({ data: { companyId: companyA, productId: stockId, name: "Pacote 6", factorToBase: 6, salePrice: "20" } }); presentationId = presentation.id;
  });

  afterAll(async () => {
    const companies = [companyA, companyB].filter(Boolean);
    await prisma.saleIdempotency.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.inventoryMovement.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.cashMovement.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.accountReceivable.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.payment.deleteMany({ where: { sale: { companyId: { in: companies } } } });
    await prisma.saleItem.deleteMany({ where: { sale: { companyId: { in: companies } } } });
    await prisma.sale.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.catalogBarcode.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.productUnitConversion.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.product.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.customer.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.auditLog.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.companyModule.deleteMany({ where: { companyId: { in: companies } } });
    const memberships = await prisma.employeeProfile.findMany({ where: { companyId: { in: companies } } });
    await prisma.employeeProfile.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.role.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.user.deleteMany({ where: { id: { in: memberships.map((item) => item.userId) } } });
    await prisma.company.deleteMany({ where: { id: { in: companies } } }); await prisma.$disconnect();
  });

  it("persists draft and isolates operator/company access", async () => {
    const draft = await sales.createDraft(userA, { items: [{ productId: serviceId, quantity: "1" }] });
    expect((await sales.getDraft(userA, draft.id)).items).toHaveLength(1);
    await expect(sales.getDraft(userB, draft.id)).rejects.toThrow("Rascunho nÃ£o encontrado");
  });

  it("revalidates presentation, creates mixed payments and cash change", async () => {
    const draft = await sales.createDraft(userA, { items: [{ productId: stockId, presentationId, quantity: "1", discount: "1", surcharge: ".50" }] });
    const completed = await sales.complete(userA, draft.id, `mixed-${suffix}`, { payments: [{ method: "CASH", amount: "9.50", tenderedAmount: "10" }, { method: "PIX", amount: "10", manuallyConfirmed: true, reference: "PIX-E2E" }] });
    expect(completed.total.toString()).toBe("19.5"); expect(completed.changeAmount.toString()).toBe("0.5"); expect(completed.payments).toHaveLength(2);
    expect(completed.items[0]?.baseQuantity.toString()).toBe("6");
    await expect(sales.getSale(companyB, completed.id)).rejects.toThrow("Venda nÃ£o encontrada");
    expect((await prisma.product.findUniqueOrThrow({ where: { id: stockId } })).stockQuantity.toString()).toBe("6");
    expect(completed.cashMovements.reduce((sum, item) => sum + Number(item.amount), 0)).toBe(19.5);
  });

  it("returns existing sale for same idempotency key and conflicts on changed content", async () => {
    const draft = await sales.createDraft(userA, { items: [{ productId: serviceId, quantity: "1" }] }); const key = `same-${suffix}`;
    const first = await sales.complete(userA, draft.id, key, { payments: [{ method: "CASH", amount: "33.34" }] });
    const repeated = await sales.complete(userA, draft.id, key, { payments: [{ method: "CASH", amount: "33.34" }] }); expect(repeated.id).toBe(first.id);
    await expect(sales.complete(userA, draft.id, key, { payments: [{ method: "CASH", amount: "33.34", tenderedAmount: "40" }] })).rejects.toThrow("conteÃºdo diferente");
    expect(await prisma.payment.count({ where: { saleId: first.id } })).toBe(1);
  });

  it("rolls back every effect when stock is insufficient", async () => {
    const draft = await sales.createDraft(userA, { items: [{ productId: stockId, presentationId, quantity: "2" }] });
    await expect(sales.complete(userA, draft.id, `rollback-${suffix}`, { payments: [{ method: "CASH", amount: "40" }] })).rejects.toThrow("Saldo insuficiente");
    expect((await prisma.sale.findUniqueOrThrow({ where: { id: draft.id } })).status).toBe("DRAFT");
    expect(await prisma.payment.count({ where: { saleId: draft.id } })).toBe(0);
    expect(await prisma.inventoryMovement.count({ where: { saleId: draft.id } })).toBe(0);
  });

  it("allows only one concurrent sale of last stock", async () => {
    const [a, b] = await Promise.all([sales.createDraft(userA, { items: [{ productId: raceId, quantity: "1" }] }), sales.createDraft(userA, { items: [{ productId: raceId, quantity: "1" }] })]);
    const results = await Promise.allSettled([sales.complete(userA, a.id, `race-a-${suffix}`, { payments: [{ method: "CASH", amount: "8" }] }), sales.complete(userA, b.id, `race-b-${suffix}`, { payments: [{ method: "CASH", amount: "8" }] })]);
    expect(results.filter((item) => item.status === "fulfilled")).toHaveLength(1); expect(results.filter((item) => item.status === "rejected")).toHaveLength(1);
  });

  it("generates distinct atomic numbers for concurrent service sales", async () => {
    const [a, b] = await Promise.all([sales.createDraft(userA, { items: [{ productId: serviceId, quantity: "1" }] }), sales.createDraft(userA, { items: [{ productId: serviceId, quantity: "1" }] })]);
    const [first, second] = await Promise.all([sales.complete(userA, a.id, `number-a-${suffix}`, { payments: [{ method: "CASH", amount: "33.34" }] }), sales.complete(userA, b.id, `number-b-${suffix}`, { payments: [{ method: "PIX", amount: "33.34", manuallyConfirmed: true }] })]);
    expect(first.number).not.toBe(second.number);
  });

  it("creates exact credit installments and idempotent cancellation reversals", async () => {
    const draft = await sales.createDraft(userA, { customerId, items: [{ productId: serviceId, quantity: "3" }] });
    const completed = await sales.complete(userA, draft.id, `credit-${suffix}`, { payments: [{ method: "STORE_CREDIT", amount: "100.02", installments: 3 }] });
    expect(completed.accountsReceivable.map((item) => item.amount.toString())).toEqual(["33.34", "33.34", "33.34"]);
    const canceled = await sales.cancel(userA, completed.id, { reason: "Cliente desistiu" }); expect(canceled.status).toBe("CANCELED");
    await sales.cancel(userA, completed.id, { reason: "Repetido" });
    expect(await prisma.cashMovement.count({ where: { saleId: completed.id, category: "SALE_REVERSAL" } })).toBe(0);
    expect(await prisma.accountReceivable.count({ where: { saleId: completed.id, status: "CANCELED" } })).toBe(3);
    expect((await prisma.customer.findUniqueOrThrow({ where: { id: customerId } })).openBalance.toString()).toBe("0");
  });

  it("blocks physical products without inventory and discounts without permission", async () => {
    await prisma.companyModule.update({ where: { companyId_code: { companyId: companyA, code: "INVENTORY" } }, data: { enabled: false } });
    try {
      const serviceDraft = await sales.createDraft(userA, { items: [{ productId: serviceId, quantity: "1" }] });
      await expect(sales.complete(userA, serviceDraft.id, `service-module-${suffix}`, { payments: [{ method: "CASH", amount: "33.34" }] })).resolves.toMatchObject({ status: "COMPLETED" });
      const draft = await sales.createDraft(userA, { items: [{ productId: stockId, quantity: "1" }] });
      await expect(sales.complete(userA, draft.id, `module-${suffix}`, { payments: [{ method: "CASH", amount: "12" }] })).rejects.toThrow("INVENTORY");
    } finally { await prisma.companyModule.update({ where: { companyId_code: { companyId: companyA, code: "INVENTORY" } }, data: { enabled: true } }); }
    const draft = await sales.createDraft(userA, { items: [{ productId: serviceId, quantity: "1", discount: "1" }] });
    await expect(sales.complete({ ...userA, permissions: ["sales:create"] }, draft.id, `discount-${suffix}`, { payments: [{ method: "CASH", amount: "32.34" }] })).rejects.toThrow("sales:discount");
  });
});
