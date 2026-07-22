import { PrismaClient } from "@prisma/client";
import { CurrentUser } from "./auth/current-user";
import { FinanceService } from "./finance/finance.service";
import { unlink } from "fs/promises";
import { join } from "path";

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDatabase("Sprint 06 real PostgreSQL acceptance", () => {
  const prisma = new PrismaClient();
  const finance = new FinanceService(prisma as never);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  let companyA: string; let companyB: string; let user: CurrentUser; let customerId: string;

  beforeAll(async () => {
    const [a, b] = await Promise.all([prisma.company.create({ data: { legalName: `Finance A ${suffix}` } }), prisma.company.create({ data: { legalName: `Finance B ${suffix}` } })]); companyA = a.id; companyB = b.id;
    const accountUser = await prisma.user.create({ data: { name: "Financeiro", email: `finance-${suffix}@cora.local` } });
    const role = await prisma.role.create({ data: { companyId: companyA, name: `Finance ${suffix}` } });
    await prisma.employeeProfile.create({ data: { companyId: companyA, userId: accountUser.id, roleId: role.id } });
    await prisma.companyModule.create({ data: { companyId: companyA, code: "FINANCE" } });
    const customer = await prisma.customer.create({ data: { companyId: companyA, name: "Cliente", creditLimit: "500", openBalance: "100" } }); customerId = customer.id;
    user = { id: accountUser.id, companyId: companyA, roleId: role.id, permissions: ["finance:read", "finance:create", "finance:update"] };
  });

  afterAll(async () => {
    const companies = [companyA, companyB].filter(Boolean);
    await prisma.financialAttachment.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.financialSettlement.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.cashMovement.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.cashRegister.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.accountPayable.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.accountReceivable.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.financialCategory.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.customer.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.auditLog.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.companyModule.deleteMany({ where: { companyId: { in: companies } } });
    const memberships = await prisma.employeeProfile.findMany({ where: { companyId: companyA } });
    await prisma.employeeProfile.deleteMany({ where: { companyId: companyA } });
    await prisma.role.deleteMany({ where: { companyId: companyA } });
    await prisma.user.deleteMany({ where: { id: { in: memberships.map((x) => x.userId) } } });
    await prisma.company.deleteMany({ where: { id: { in: companies } } });
    await prisma.$disconnect();
  });

  it("supports partial payable payments and creates linked cash movements", async () => {
    const account = await finance.createPayable(user, { description: "Aluguel", amount: "100.00", dueDate: "2099-01-01T12:00:00.000Z" });
    const first = await finance.settlePayable(user, account.id, { amount: "40.00", method: "PIX" });
    expect(first.status).toBe("PENDING"); expect(first.paidAmount.toString()).toBe("40"); expect(first.settlements).toHaveLength(1);
    const second = await finance.settlePayable(user, account.id, { amount: "60.00", method: "CASH" });
    expect(second.status).toBe("PAID"); expect(second.settlements).toHaveLength(2);
    expect(await prisma.cashMovement.count({ where: { companyId: companyA, category: "ACCOUNT_PAYABLE" } })).toBe(2);
  });

  it("creates monthly recurrence and protects receipt attachments by company", async () => {
    const first = await finance.createPayable(user, { description: "Internet", amount: "50.00", dueDate: "2099-01-15T12:00:00.000Z", recurrence: "MONTHLY", recurrenceCount: 3 });
    expect(await prisma.accountPayable.count({ where: { companyId: companyA, description: "Internet" } })).toBe(3);
    const attachment = await finance.attach(user, "payables", first.id, { originalname: "recibo.pdf", mimetype: "application/pdf", size: 4, buffer: Buffer.from("%PDF") });
    expect((await finance.downloadAttachment(companyA, attachment.id)).buffer.toString()).toBe("%PDF");
    await expect(finance.downloadAttachment(companyB, attachment.id)).rejects.toThrow("não encontrado");
    await unlink(join(process.cwd(), "storage", "finance", attachment.storageKey));
  });

  it("receives partially, preserves history, and reduces customer balance", async () => {
    const account = await prisma.accountReceivable.create({ data: { companyId: companyA, customerId, origin: "SALE", description: "Fiado", amount: "100", dueDate: new Date("2099-01-01") } });
    await finance.settleReceivable(user, account.id, { amount: "35.00", method: "PIX" });
    const completed = await finance.settleReceivable(user, account.id, { amount: "65.00", method: "CASH" });
    expect(completed.status).toBe("PAID"); expect(completed.settlements).toHaveLength(2);
    expect((await prisma.customer.findUniqueOrThrow({ where: { id: customerId } })).openBalance.toString()).toBe("0");
    await expect(finance.settleReceivable(user, account.id, { amount: "1.00", method: "CASH" })).rejects.toThrow("não aceita");
  });

  it("isolates accounts by company", async () => {
    const foreign = await prisma.accountPayable.create({ data: { companyId: companyB, description: "Outra empresa", amount: "10", dueDate: new Date("2099-01-01") } });
    await expect(finance.settlePayable(user, foreign.id, { amount: "10.00", method: "CASH" })).rejects.toThrow("não encontrada");
  });

  it("allows only one open register and closes with expected difference", async () => {
    const opened = await finance.openRegister(user, { openingBalance: "100.00" });
    await expect(finance.openRegister(user, { openingBalance: "0.00" })).rejects.toThrow("caixa aberto");
    await finance.manualMovement(user, opened.id, { type: "IN", amount: "50.00", method: "CASH", description: "Reforço" });
    await finance.manualMovement(user, opened.id, { type: "OUT", amount: "20.00", method: "CASH", description: "Sangria" });
    const closed = await finance.closeRegister(user, opened.id, { closingBalance: "129.00" });
    expect(closed.expectedBalance!.toString()).toBe("130"); expect(closed.difference!.toString()).toBe("-1"); expect(closed.status).toBe("CLOSED");
  });

  it("reconciles orphan automatic movements once", async () => {
    const opened = await finance.openRegister(user, { openingBalance: "0.00" });
    await prisma.cashMovement.create({ data: { companyId: companyA, userId: user.id, category: "SALE", description: "Venda antiga", amount: "25" } });
    expect((await finance.reconcile(user, opened.id)).linked).toBe(1);
    expect((await finance.reconcile(user, opened.id)).linked).toBe(0);
    await finance.closeRegister(user, opened.id, { closingBalance: "25.00" });
  });
});
