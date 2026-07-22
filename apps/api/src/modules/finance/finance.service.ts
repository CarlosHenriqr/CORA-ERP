import { BadRequestException, ConflictException, Injectable, NotFoundException } from "@nestjs/common";
import { CashRegisterStatus, FinancialCategoryType, FinancialSettlementType, FinancialStatus, Prisma } from "@prisma/client";
import { CurrentUser } from "../auth/current-user";
import { PrismaService } from "../prisma/prisma.service";
import { mkdir, readFile, unlink, writeFile } from "fs/promises";
import { join } from "path";
import { randomUUID } from "crypto";
import { CancelFinancialDto, CloseCashRegisterDto, CreateCashMovementDto, CreateFinancialCategoryDto, CreatePayableDto, FinanceQueryDto, OpenCashRegisterDto, SettleAccountDto } from "./dto/finance.dto";
import { accountStatus, expectedCash, money, remaining, validateSettlement } from "./finance-rules";

type Tx = Prisma.TransactionClient;
export type FinanceFile = { mimetype: string; size: number; buffer: Buffer; originalname: string };

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  categories(companyId: string) {
    return this.prisma.financialCategory.findMany({ where: { companyId, active: true }, orderBy: { name: "asc" } });
  }

  async createCategory(user: CurrentUser, dto: CreateFinancialCategoryDto) {
    const name = dto.name.trim();
    try {
      return await this.prisma.financialCategory.create({ data: { companyId: user.companyId, name, type: dto.type } });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ConflictException("Categoria já existe");
      throw error;
    }
  }

  async payables(companyId: string, query: FinanceQueryDto) {
    await this.refreshOverdue(companyId, "payable");
    const where: Prisma.AccountPayableWhereInput = { companyId, ...this.filter(query) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.accountPayable.findMany({ where, include: { supplier: true, financialCategory: true, settlements: { orderBy: { createdAt: "desc" } }, attachments: { select: { id: true, originalName: true, mimeType: true, size: true } } }, orderBy: [{ dueDate: "asc" }, { id: "asc" }], skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
      this.prisma.accountPayable.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async createPayable(user: CurrentUser, dto: CreatePayableDto) {
    if (dto.supplierId && !(await this.prisma.supplier.findFirst({ where: { id: dto.supplierId, companyId: user.companyId } }))) throw new NotFoundException("Fornecedor não encontrado");
    if (dto.categoryId) await this.requireCategory(this.prisma, user.companyId, dto.categoryId, [FinancialCategoryType.PAYABLE, FinancialCategoryType.BOTH]);
    if (dto.recurrence && dto.recurrence !== "MONTHLY") throw new BadRequestException("Recorrência suportada: MONTHLY");
    if (dto.recurrence && !dto.recurrenceCount) throw new BadRequestException("Informe a quantidade da recorrência");
    return this.prisma.$transaction(async (tx) => {
      const count = dto.recurrence ? dto.recurrenceCount! : 1;
      let first: Awaited<ReturnType<typeof tx.accountPayable.create>> | undefined;
      for (let index = 0; index < count; index++) {
        const dueDate = new Date(dto.dueDate); dueDate.setUTCMonth(dueDate.getUTCMonth() + index);
        const item = await tx.accountPayable.create({ data: { companyId: user.companyId, supplierId: dto.supplierId || null, categoryId: dto.categoryId || null, description: dto.description.trim(), amount: money(dto.amount), dueDate, recurrence: dto.recurrence ? `${dto.recurrence}:${index + 1}/${count}` : null, notes: dto.notes?.trim() || null } });
        first ??= item;
      }
      await this.audit(tx, user, "finance.payable.create", "AccountPayable", first!.id, { amount: dto.amount, recurrence: dto.recurrence ?? null, count });
      return first!;
    });
  }

  settlePayable(user: CurrentUser, id: string, dto: SettleAccountDto) {
    return this.serializable(async (tx) => {
      const account = await tx.accountPayable.findFirst({ where: { id, companyId: user.companyId } });
      if (!account) throw new NotFoundException("Conta a pagar não encontrada");
      if (account.status === FinancialStatus.CANCELED || account.status === FinancialStatus.PAID) throw new ConflictException("Conta não aceita novos pagamentos");
      const amount = validateSettlement(account.amount, account.paidAmount, dto.amount);
      const open = await tx.cashRegister.findFirst({ where: { companyId: user.companyId, status: CashRegisterStatus.OPEN } });
      const movement = await tx.cashMovement.create({ data: { companyId: user.companyId, cashRegisterId: open?.id, userId: user.id, category: "ACCOUNT_PAYABLE", description: `Pagamento: ${account.description}`, method: dto.method, amount: amount.negated() } });
      const paidAmount = money(account.paidAmount.plus(amount));
      const status = accountStatus(account.amount, paidAmount, account.dueDate);
      await tx.financialSettlement.create({ data: { companyId: user.companyId, userId: user.id, accountPayableId: id, cashMovementId: movement.id, type: FinancialSettlementType.PAYMENT, method: dto.method, amount, notes: dto.notes?.trim() || null } });
      await tx.accountPayable.update({ where: { id }, data: { paidAmount, status, paidAt: status === FinancialStatus.PAID ? new Date() : null } });
      await this.audit(tx, user, "finance.payable.payment", "AccountPayable", id, { amount: amount.toString(), remaining: remaining(account.amount, paidAmount).toString() });
      return tx.accountPayable.findUniqueOrThrow({ where: { id }, include: { settlements: true } });
    });
  }

  cancelPayable(user: CurrentUser, id: string, dto: CancelFinancialDto) {
    return this.serializable(async (tx) => {
      const account = await tx.accountPayable.findFirst({ where: { id, companyId: user.companyId } });
      if (!account) throw new NotFoundException("Conta a pagar não encontrada");
      if (account.status === FinancialStatus.CANCELED) return account;
      if (account.paidAmount.greaterThan(0)) throw new ConflictException("Conta com pagamentos exige estorno antes do cancelamento");
      const updated = await tx.accountPayable.update({ where: { id }, data: { status: FinancialStatus.CANCELED, canceledAt: new Date(), notes: [account.notes, `Cancelamento: ${dto.reason.trim()}`].filter(Boolean).join("\n") } });
      await this.audit(tx, user, "finance.payable.cancel", "AccountPayable", id, { reason: dto.reason.trim() });
      return updated;
    });
  }

  async receivables(companyId: string, query: FinanceQueryDto) {
    await this.refreshOverdue(companyId, "receivable");
    const where: Prisma.AccountReceivableWhereInput = { companyId, ...this.filter(query) };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.accountReceivable.findMany({ where, include: { customer: true, sale: { select: { number: true } }, financialCategory: true, settlements: { orderBy: { createdAt: "desc" } }, attachments: { select: { id: true, originalName: true, mimeType: true, size: true } } }, orderBy: [{ dueDate: "asc" }, { id: "asc" }], skip: (query.page - 1) * query.pageSize, take: query.pageSize }),
      this.prisma.accountReceivable.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  settleReceivable(user: CurrentUser, id: string, dto: SettleAccountDto) {
    return this.serializable(async (tx) => {
      const account = await tx.accountReceivable.findFirst({ where: { id, companyId: user.companyId } });
      if (!account) throw new NotFoundException("Conta a receber não encontrada");
      if (account.status === FinancialStatus.CANCELED || account.status === FinancialStatus.PAID) throw new ConflictException("Conta não aceita novos recebimentos");
      const amount = validateSettlement(account.amount, account.receivedAmount, dto.amount);
      const open = await tx.cashRegister.findFirst({ where: { companyId: user.companyId, status: CashRegisterStatus.OPEN } });
      const movement = await tx.cashMovement.create({ data: { companyId: user.companyId, cashRegisterId: open?.id, saleId: account.saleId, userId: user.id, category: "ACCOUNT_RECEIVABLE", description: `Recebimento: ${account.description}`, method: dto.method, amount } });
      const receivedAmount = money(account.receivedAmount.plus(amount));
      const status = accountStatus(account.amount, receivedAmount, account.dueDate);
      await tx.financialSettlement.create({ data: { companyId: user.companyId, userId: user.id, accountReceivableId: id, cashMovementId: movement.id, type: FinancialSettlementType.RECEIPT, method: dto.method, amount, notes: dto.notes?.trim() || null } });
      await tx.accountReceivable.update({ where: { id }, data: { receivedAmount, status, paidAt: status === FinancialStatus.PAID ? new Date() : null } });
      if (account.customerId) await tx.customer.updateMany({ where: { id: account.customerId, companyId: user.companyId, openBalance: { gte: amount } }, data: { openBalance: { decrement: amount } } });
      await this.audit(tx, user, "finance.receivable.receipt", "AccountReceivable", id, { amount: amount.toString(), remaining: remaining(account.amount, receivedAmount).toString() });
      return tx.accountReceivable.findUniqueOrThrow({ where: { id }, include: { settlements: true } });
    });
  }

  async attach(user: CurrentUser, kind: string, id: string, file?: FinanceFile) {
    if (!file) throw new BadRequestException("Arquivo obrigatório");
    if (!(["application/pdf", "image/png", "image/jpeg"] as string[]).includes(file.mimetype)) throw new BadRequestException("Somente PDF, PNG ou JPEG");
    if (!file.size || file.size > 5 * 1024 * 1024) throw new BadRequestException("Arquivo deve ter até 5 MB");
    const field = kind === "payables" ? "accountPayableId" : kind === "receivables" ? "accountReceivableId" : null;
    if (!field) throw new BadRequestException("Tipo de conta inválido");
    const exists = field === "accountPayableId"
      ? await this.prisma.accountPayable.findFirst({ where: { id, companyId: user.companyId } })
      : await this.prisma.accountReceivable.findFirst({ where: { id, companyId: user.companyId } });
    if (!exists) throw new NotFoundException("Conta não encontrada");
    const storageKey = randomUUID();
    const directory = join(process.cwd(), "storage", "finance");
    await mkdir(directory, { recursive: true });
    const path = join(directory, storageKey);
    await writeFile(path, file.buffer, { flag: "wx" });
    try {
      const attachment = await this.prisma.financialAttachment.create({ data: { companyId: user.companyId, userId: user.id, [field]: id, storageKey, originalName: file.originalname.slice(0, 255), mimeType: file.mimetype, size: file.size } });
      await this.audit(this.prisma, user, "finance.attachment.create", "FinancialAttachment", attachment.id, { accountId: id, kind });
      return attachment;
    } catch (error) {
      await unlink(path).catch(() => undefined);
      throw error;
    }
  }

  async downloadAttachment(companyId: string, id: string) {
    const attachment = await this.prisma.financialAttachment.findFirst({ where: { id, companyId } });
    if (!attachment) throw new NotFoundException("Anexo não encontrado");
    const path = join(process.cwd(), "storage", "finance", attachment.storageKey);
    try { return { ...attachment, buffer: await readFile(path) }; }
    catch { throw new NotFoundException("Arquivo do anexo indisponível"); }
  }

  currentRegister(companyId: string) { return this.registerDetail(this.prisma, companyId, { status: CashRegisterStatus.OPEN }); }
  registers(companyId: string) { return this.prisma.cashRegister.findMany({ where: { companyId }, include: { openedBy: { select: { name: true } }, closedBy: { select: { name: true } } }, orderBy: { openedAt: "desc" }, take: 50 }); }

  openRegister(user: CurrentUser, dto: OpenCashRegisterDto) {
    return this.serializable(async (tx) => {
      if (await tx.cashRegister.findFirst({ where: { companyId: user.companyId, status: CashRegisterStatus.OPEN } })) throw new ConflictException("Já existe caixa aberto");
      const item = await tx.cashRegister.create({ data: { companyId: user.companyId, openedByUserId: user.id, openingBalance: money(dto.openingBalance) } });
      await this.audit(tx, user, "finance.cash.open", "CashRegister", item.id, { openingBalance: dto.openingBalance });
      return item;
    });
  }

  manualMovement(user: CurrentUser, id: string, dto: CreateCashMovementDto) {
    return this.serializable(async (tx) => {
      await this.requireOpenRegister(tx, user.companyId, id);
      const amount = money(dto.amount);
      if (!amount.greaterThan(0)) throw new BadRequestException("Valor deve ser positivo");
      const item = await tx.cashMovement.create({ data: { companyId: user.companyId, cashRegisterId: id, userId: user.id, category: dto.type === "IN" ? "MANUAL_IN" : "MANUAL_OUT", description: dto.description.trim(), method: dto.method, amount: dto.type === "IN" ? amount : amount.negated() } });
      await this.audit(tx, user, "finance.cash.movement", "CashMovement", item.id, { type: dto.type, amount: amount.toString() });
      return item;
    });
  }

  reconcile(user: CurrentUser, id: string) {
    return this.serializable(async (tx) => {
      const register = await this.requireOpenRegister(tx, user.companyId, id);
      const result = await tx.cashMovement.updateMany({ where: { companyId: user.companyId, cashRegisterId: null, createdAt: { gte: register.openedAt } }, data: { cashRegisterId: id } });
      await this.audit(tx, user, "finance.cash.reconcile", "CashRegister", id, { linked: result.count });
      return { linked: result.count, register: await this.registerDetail(tx, user.companyId, { id }) };
    });
  }

  closeRegister(user: CurrentUser, id: string, dto: CloseCashRegisterDto) {
    return this.serializable(async (tx) => {
      const register = await this.requireOpenRegister(tx, user.companyId, id);
      const movements = await tx.cashMovement.findMany({ where: { companyId: user.companyId, cashRegisterId: id }, select: { amount: true } });
      const expectedBalance = expectedCash(register.openingBalance, movements.map((item) => item.amount));
      const closingBalance = money(dto.closingBalance);
      const difference = money(closingBalance.minus(expectedBalance));
      const updated = await tx.cashRegister.update({ where: { id }, data: { status: CashRegisterStatus.CLOSED, closedByUserId: user.id, closedAt: new Date(), expectedBalance, closingBalance, difference } });
      await this.audit(tx, user, "finance.cash.close", "CashRegister", id, { expectedBalance: expectedBalance.toString(), closingBalance: closingBalance.toString(), difference: difference.toString() });
      return updated;
    });
  }

  private filter(query: FinanceQueryDto) {
    return { ...(query.status ? { status: query.status } : {}), ...((query.from || query.to) ? { dueDate: { ...(query.from ? { gte: new Date(query.from) } : {}), ...(query.to ? { lte: new Date(query.to) } : {}) } } : {}) };
  }
  private async refreshOverdue(companyId: string, kind: "payable" | "receivable") {
    const model = kind === "payable" ? this.prisma.accountPayable : this.prisma.accountReceivable;
    await (model.updateMany as Function)({ where: { companyId, status: FinancialStatus.PENDING, dueDate: { lt: new Date() } }, data: { status: FinancialStatus.OVERDUE } });
  }
  private async requireCategory(tx: Tx | PrismaService, companyId: string, id: string, types: FinancialCategoryType[]) {
    const category = await tx.financialCategory.findFirst({ where: { id, companyId, active: true, type: { in: types } } });
    if (!category) throw new NotFoundException("Categoria financeira não encontrada");
    return category;
  }
  private async requireOpenRegister(tx: Tx, companyId: string, id: string) {
    const item = await tx.cashRegister.findFirst({ where: { id, companyId, status: CashRegisterStatus.OPEN } });
    if (!item) throw new NotFoundException("Caixa aberto não encontrado");
    return item;
  }
  private registerDetail(tx: Tx | PrismaService, companyId: string, where: Prisma.CashRegisterWhereInput) {
    return tx.cashRegister.findFirst({ where: { ...where, companyId }, include: { openedBy: { select: { name: true } }, closedBy: { select: { name: true } }, movements: { orderBy: { createdAt: "desc" } } } });
  }
  private audit(tx: Tx | PrismaService, user: CurrentUser, action: string, entity: string, entityId: string, metadata?: Prisma.InputJsonValue) {
    return tx.auditLog.create({ data: { companyId: user.companyId, userId: user.id, action, entity, entityId, metadata } });
  }
  private async serializable<T>(operation: (tx: Tx) => Promise<T>, attempt = 0): Promise<T> {
    try { return await this.prisma.$transaction(operation, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }); }
    catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034" && attempt < 2) return this.serializable(operation, attempt + 1);
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") throw new ConflictException("Operação financeira concorrente em conflito");
      throw error;
    }
  }
}
