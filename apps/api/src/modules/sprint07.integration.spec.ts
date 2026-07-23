import { PaymentMethod, PrismaClient, ProductType } from "@prisma/client";
import { ReportsService } from "./reports/reports.service";

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDatabase("Sprint 07 reports acceptance", () => {
  const prisma = new PrismaClient();
  const reports = new ReportsService(prisma as never);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  let companyA: string; let companyB: string; let userA: string; let userB: string; let productA: string; let customerA: string;

  beforeAll(async () => {
    const [a, b] = await Promise.all([
      prisma.company.create({ data: { legalName: `Reports A ${suffix}` } }),
      prisma.company.create({ data: { legalName: `Reports B ${suffix}` } }),
    ]);
    companyA = a.id; companyB = b.id;
    const [ua, ub] = await Promise.all([
      prisma.user.create({ data: { name: "Reporter A", email: `report-a-${suffix}@cora.local` } }),
      prisma.user.create({ data: { name: "Reporter B", email: `report-b-${suffix}@cora.local` } }),
    ]);
    userA = ua.id; userB = ub.id;
    const [product, customer] = await Promise.all([
      prisma.product.create({ data: { companyId: companyA, name: "Produto report", type: ProductType.PRODUCT, salePrice: "100", costPrice: "30", stockQuantity: "2", minimumStock: "5" } }),
      prisma.customer.create({ data: { companyId: companyA, name: "Cliente report" } }),
      prisma.product.create({ data: { companyId: companyB, name: "Produto B", type: ProductType.PRODUCT, salePrice: "999", costPrice: "1", stockQuantity: "1", minimumStock: "5" } }),
    ]);
    productA = product.id; customerA = customer.id;
    await prisma.companyModule.createMany({ data: ["SALES", "REPORTS", "FINANCE", "INVENTORY"].flatMap((code) => [{ companyId: companyA, code }, { companyId: companyB, code }]) });
    await createCompletedSale(companyA, userA, productA, customerA, 1, "100.00", "30.00", PaymentMethod.CASH);
    await createCompletedSale(companyA, userA, productA, customerA, 2, "50.00", "30.00", PaymentMethod.PIX);
    const productB = await prisma.product.findFirstOrThrow({ where: { companyId: companyB } });
    await createCompletedSale(companyB, userB, productB.id, null, 1, "999.00", "1.00", PaymentMethod.CASH);
    await prisma.accountPayable.create({ data: { companyId: companyA, description: "Aluguel report", amount: "300.00", paidAmount: "100.00", dueDate: new Date() } });
    await prisma.accountReceivable.create({ data: { companyId: companyA, customerId: customerA, origin: "MANUAL", description: "Receber report", amount: "200.00", receivedAmount: "50.00", dueDate: new Date("2099-01-01T12:00:00.000Z") } });
    await prisma.accountReceivable.create({ data: { companyId: companyA, customerId: customerA, origin: "MANUAL", description: "Vencido report", amount: "80.00", receivedAmount: "10.00", dueDate: new Date("2000-01-01T12:00:00.000Z") } });
  });

  afterAll(async () => {
    const companies = [companyA, companyB].filter(Boolean);
    await prisma.cashMovement.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.accountPayable.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.accountReceivable.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.payment.deleteMany({ where: { sale: { companyId: { in: companies } } } });
    await prisma.saleItem.deleteMany({ where: { sale: { companyId: { in: companies } } } });
    await prisma.sale.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.product.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.customer.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.companyModule.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.user.deleteMany({ where: { id: { in: [userA, userB].filter(Boolean) } } });
    await prisma.company.deleteMany({ where: { id: { in: companies } } });
    await prisma.$disconnect();
  });

  it("conciles dashboard with operational source data and estimates gross profit", async () => {
    const dashboard = await reports.dashboard(companyA, {});
    expect(dashboard.salesPeriod.toString()).toBe("150");
    expect(dashboard.ticketAverage.toString()).toBe("75");
    expect(dashboard.grossProfit.toString()).toBe("60");
    expect(dashboard.payablesOpen.toString()).toBe("200");
    expect(dashboard.receivablesOpen.toString()).toBe("220");
    expect(dashboard.overdueReceivables.toString()).toBe("70");
    expect(dashboard.lowStockCount).toBe(1);
  });

  it("filters sales by payment method and isolates companies", async () => {
    const cash = await reports.sales(companyA, { paymentMethod: PaymentMethod.CASH, page: 1, pageSize: 25 });
    expect(cash.total).toBe(1);
    expect(cash.totals.revenue.toString()).toBe("100");
    const companyBReport = await reports.sales(companyB, { page: 1, pageSize: 25 });
    expect(companyBReport.total).toBe(1);
    expect(companyBReport.totals.revenue.toString()).toBe("999");
  });

  it("returns low stock and finance delinquency reports", async () => {
    expect((await reports.inventory(companyA)).items).toHaveLength(1);
    const finance = await reports.finance(companyA, { from: "1999-01-01", to: "2099-01-01" });
    expect(finance.totals.overdueReceivables.toString()).toBe("70");
    expect(finance.receivables.some((item) => item.status === "OVERDUE")).toBe(true);
  });

  async function createCompletedSale(companyId: string, userId: string, productId: string, customerId: string | null, quantity: number, total: string, costPrice: string, method: PaymentMethod) {
    const sale = await prisma.sale.create({ data: { companyId, userId, customerId, number: quantity, status: "COMPLETED", subtotal: total, total, completedAt: new Date() } });
    await prisma.saleItem.create({ data: { saleId: sale.id, productId, description: `Item ${quantity}`, quantity, baseQuantity: quantity, unitPrice: total, costPrice, total } });
    await prisma.payment.create({ data: { saleId: sale.id, method, amount: total, manuallyConfirmed: true, paidAt: new Date() } });
    await prisma.cashMovement.create({ data: { companyId, saleId: sale.id, userId, category: "SALE", description: `Venda ${quantity}`, method, amount: total } });
  }
});
