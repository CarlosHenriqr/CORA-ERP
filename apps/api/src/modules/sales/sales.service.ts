import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { FinancialStatus, InventoryMovementType, PaymentMethod, Prisma, ProductType, SaleStatus } from "@prisma/client";
import { createHash } from "crypto";
import { CurrentUser } from "../auth/current-user";
import { PrismaService } from "../prisma/prisma.service";
import { CancelSaleDto } from "./dto/cancel-sale.dto";
import { CompletePaymentDto, CompleteSaleDto } from "./dto/complete-sale.dto";
import { CreateDraftDto } from "./dto/create-draft.dto";
import { SaleItemDto } from "./dto/sale-item.dto";
import { SaleQueryDto } from "./dto/sale-query.dto";
import { UpdateDraftDto } from "./dto/update-draft.dto";
import { calculateChange, calculateSaleLine, decimal as D, hasCreditLimit, roundMoney as money, splitInstallmentAmounts } from "./sales-rules";

type Tx = Prisma.TransactionClient;

@Injectable()
export class SalesService {
  constructor(private readonly prisma: PrismaService) {}

  async createDraft(user: CurrentUser, dto: CreateDraftDto) {
    return this.prisma.$transaction(async (tx) => {
      await this.requireCustomer(tx, user.companyId, dto.customerId);
      const sale = await tx.sale.create({ data: { companyId: user.companyId, userId: user.id, customerId: dto.customerId || null, number: null } });
      if (dto.items?.length) await this.replaceItems(tx, sale.id, user.companyId, dto.items);
      await this.audit(tx, user, "sales.draft.create", sale.id);
      return this.findSale(tx, user.companyId, sale.id);
    });
  }

  async getDraft(user: CurrentUser, id: string) {
    const sale = await this.prisma.sale.findFirst({ where: { id, companyId: user.companyId, userId: user.id, status: SaleStatus.DRAFT }, include: this.include() });
    if (!sale) throw new NotFoundException("Rascunho nÃ£o encontrado");
    return sale;
  }

  async updateDraft(user: CurrentUser, id: string, dto: UpdateDraftDto) {
    return this.prisma.$transaction(async (tx) => {
      await this.requireDraft(tx, user, id);
      if (dto.customerId !== undefined) await this.requireCustomer(tx, user.companyId, dto.customerId || undefined);
      if (dto.items) await this.replaceItems(tx, id, user.companyId, dto.items);
      if (dto.customerId !== undefined) await tx.sale.update({ where: { id }, data: { customerId: dto.customerId || null } });
      await this.audit(tx, user, "sales.draft.update", id);
      return this.findSale(tx, user.companyId, id);
    });
  }

  async complete(user: CurrentUser, draftId: string, key: string | undefined, dto: CompleteSaleDto) {
    if (!key || key.length < 8 || key.length > 128) throw new BadRequestException("Idempotency-Key obrigatÃ³ria, entre 8 e 128 caracteres");
    if (!dto.payments.length) throw new BadRequestException("Informe ao menos um pagamento");
    const requestHash = createHash("sha256").update(JSON.stringify({ draftId, payments: dto.payments.map((item) => ({ method: item.method, amount: item.amount, tenderedAmount: item.tenderedAmount ?? null, reference: item.reference?.trim() || null, manuallyConfirmed: Boolean(item.manuallyConfirmed), installments: item.installments ?? null, firstDueDate: item.firstDueDate ?? null })) })).digest("hex");
    const previous = await this.prisma.saleIdempotency.findUnique({ where: { companyId_key: { companyId: user.companyId, key } }, include: { sale: { include: this.include() } } });
    if (previous) {
      if (previous.requestHash !== requestHash) throw new ConflictException("Idempotency-Key reutilizada com conteÃºdo diferente");
      return previous.sale;
    }

    try {
      return await this.serializable(async (tx) => {
        const duplicate = await tx.saleIdempotency.findUnique({ where: { companyId_key: { companyId: user.companyId, key } }, include: { sale: { include: this.include() } } });
        if (duplicate) {
          if (duplicate.requestHash !== requestHash) throw new ConflictException("Idempotency-Key reutilizada com conteÃºdo diferente");
          return duplicate.sale;
        }
        const draft = await this.requireDraft(tx, user, draftId);
        const draftItems = await tx.saleItem.findMany({ where: { saleId: draftId }, orderBy: { productId: "asc" } });
        if (!draftItems.length) throw new BadRequestException("Rascunho sem itens");
        const requested = draftItems.map((item) => ({ productId: item.productId, presentationId: item.presentationId || undefined, quantity: item.quantity.toString(), discount: item.discount.toString(), surcharge: item.surcharge.toString() }));
        const calculated = await this.calculateItems(tx, user.companyId, requested);
        const hasDiscount = calculated.some((item) => item.discount.greaterThan(0));
        if (hasDiscount && !user.permissions.includes("sales:discount")) throw new ForbiddenException("PermissÃ£o sales:discount obrigatÃ³ria");
        const needsInventory = calculated.some((item) => item.productType === ProductType.PRODUCT);
        if (needsInventory && !(await this.moduleEnabled(tx, user.companyId, "INVENTORY"))) throw new ForbiddenException("MÃ³dulo INVENTORY obrigatÃ³rio para vender produto fÃ­sico");
        const customer = await this.requireCustomer(tx, user.companyId, draft.customerId || undefined);
        const subtotal = money(calculated.reduce((sum, item) => sum.plus(item.gross), D(0)));
        const discountTotal = money(calculated.reduce((sum, item) => sum.plus(item.discount), D(0)));
        const surchargeTotal = money(calculated.reduce((sum, item) => sum.plus(item.surcharge), D(0)));
        const total = money(subtotal.minus(discountTotal).plus(surchargeTotal));
        if (total.isNegative()) throw new BadRequestException("Total da venda nÃ£o pode ser negativo");
        const payment = await this.validatePayments(tx, user.companyId, customer, dto.payments, total);

        const physical = new Map<string, Prisma.Decimal>();
        for (const item of calculated.filter((entry) => entry.productType === ProductType.PRODUCT)) {
          physical.set(item.productId, (physical.get(item.productId) ?? D(0)).plus(item.baseQuantity));
        }
        for (const [productId, quantity] of [...physical.entries()].sort(([a], [b]) => a.localeCompare(b))) {
          const updated = await tx.product.updateMany({ where: { id: productId, companyId: user.companyId, active: true, type: ProductType.PRODUCT, stockQuantity: { gte: quantity } }, data: { stockQuantity: { decrement: quantity } } });
          if (updated.count !== 1) throw new ConflictException("Saldo insuficiente ou produto indisponÃ­vel");
          const product = await tx.product.findUniqueOrThrow({ where: { id: productId } });
          await tx.inventoryMovement.create({ data: { companyId: user.companyId, productId, userId: user.id, saleId: draftId, quantity: quantity.negated(), balanceBefore: product.stockQuantity.plus(quantity), balanceAfter: product.stockQuantity, type: InventoryMovementType.SALE, reason: `Venda ${draftId}`, origin: "SALE", originId: draftId } });
        }

        await tx.saleItem.deleteMany({ where: { saleId: draftId } });
        await tx.saleItem.createMany({ data: calculated.map((item) => ({ saleId: draftId, productId: item.productId, presentationId: item.presentationId, description: item.description, presentationName: item.presentationName, conversionFactor: item.factor, quantity: item.quantity, baseQuantity: item.baseQuantity, unitPrice: item.unitPrice, costPrice: item.costPrice, discount: item.discount, surcharge: item.surcharge, total: item.total })) });
        const company = await tx.company.update({ where: { id: user.companyId }, data: { saleCounter: { increment: 1 } }, select: { saleCounter: true } });
        await tx.sale.update({ where: { id: draftId }, data: { number: company.saleCounter, status: SaleStatus.COMPLETED, subtotal, discountTotal, surchargeTotal, total, changeAmount: payment.change, completedAt: new Date(), discountAuthorUserId: hasDiscount ? user.id : null } });
        await tx.payment.createMany({ data: dto.payments.map((entry) => ({ saleId: draftId, method: entry.method as PaymentMethod, amount: D(entry.amount), tenderedAmount: entry.tenderedAmount ? D(entry.tenderedAmount) : null, reference: entry.reference?.trim() || null, manuallyConfirmed: entry.method === "CASH" || entry.method === "STORE_CREDIT" ? true : Boolean(entry.manuallyConfirmed), paidAt: entry.method === "STORE_CREDIT" ? null : new Date() })) });
        const openRegister = await tx.cashRegister.findFirst({ where: { companyId: user.companyId, status: "OPEN" }, select: { id: true } });
        for (const entry of dto.payments.filter((item) => item.method !== "STORE_CREDIT")) {
          await tx.cashMovement.create({ data: { companyId: user.companyId, cashRegisterId: openRegister?.id, saleId: draftId, userId: user.id, category: "SALE", description: `Venda ${company.saleCounter}`, method: entry.method as PaymentMethod, amount: D(entry.amount) } });
        }
        for (const entry of dto.payments.filter((item) => item.method === "STORE_CREDIT")) await this.createReceivables(tx, user.companyId, draftId, customer!.id, entry);
        if (payment.credit.greaterThan(0)) await tx.customer.update({ where: { id: customer!.id }, data: { openBalance: { increment: payment.credit } } });
        await tx.saleIdempotency.create({ data: { companyId: user.companyId, saleId: draftId, key, requestHash } });
        await this.audit(tx, user, "sales.complete", draftId, { number: company.saleCounter, total: total.toString(), key });
        return this.findSale(tx, user.companyId, draftId);
      });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002") {
        const found = await this.prisma.saleIdempotency.findUnique({ where: { companyId_key: { companyId: user.companyId, key } }, include: { sale: { include: this.include() } } });
        if (found?.requestHash === requestHash) return found.sale;
      }
      throw error;
    }
  }

  async list(companyId: string, query: SaleQueryDto) {
    const numeric = query.search && /^\d+$/.test(query.search) ? Number(query.search) : undefined;
    const where: Prisma.SaleWhereInput = { companyId, ...(query.status ? { status: query.status } : {}), ...(query.search ? { OR: [...(numeric ? [{ number: numeric }] : []), { customer: { name: { contains: query.search, mode: "insensitive" } } }] } : {}) };
    const [items, total] = await this.prisma.$transaction([this.prisma.sale.findMany({ where, include: { customer: true, user: { select: { name: true } }, payments: true }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], skip: (query.page - 1) * query.pageSize, take: query.pageSize }), this.prisma.sale.count({ where })]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async getSale(companyId: string, id: string) {
    const sale = await this.prisma.sale.findFirst({ where: { id, companyId }, include: this.include() });
    if (!sale) throw new NotFoundException("Venda nÃ£o encontrada");
    return sale;
  }

  async cancel(user: CurrentUser, id: string, dto: CancelSaleDto) {
    return this.serializable(async (tx) => {
      const sale = await tx.sale.findFirst({ where: { id, companyId: user.companyId }, include: { items: true, accountsReceivable: true, cashMovements: true, payments: true, inventoryMovements: { where: { type: InventoryMovementType.SALE } } } });
      if (!sale) throw new NotFoundException("Venda nÃ£o encontrada");
      if (sale.status === SaleStatus.CANCELED) return this.findSale(tx, user.companyId, id);
      if (sale.status !== SaleStatus.COMPLETED) throw new ConflictException("Somente venda concluÃ­da pode ser cancelada");
      const physical = new Map<string, Prisma.Decimal>();
      for (const movement of sale.inventoryMovements) physical.set(movement.productId, (physical.get(movement.productId) ?? D(0)).plus(movement.quantity.abs()));
      for (const [productId, quantity] of [...physical.entries()].sort(([a], [b]) => a.localeCompare(b))) {
        await tx.product.update({ where: { id: productId }, data: { stockQuantity: { increment: quantity } } });
        const product = await tx.product.findUniqueOrThrow({ where: { id: productId } });
        await tx.inventoryMovement.create({ data: { companyId: user.companyId, productId, userId: user.id, saleId: id, quantity, balanceBefore: product.stockQuantity.minus(quantity), balanceAfter: product.stockQuantity, type: InventoryMovementType.REVERSAL, reason: dto.reason.trim(), origin: "SALE_CANCELLATION", originId: id } });
      }
      const pendingStatuses = [FinancialStatus.PENDING, FinancialStatus.OVERDUE];
      const pendingCredit = sale.accountsReceivable.filter((item) => item.status === FinancialStatus.PENDING || item.status === FinancialStatus.OVERDUE).reduce((sum, item) => sum.plus(item.amount.minus(item.receivedAmount)), D(0));
      await tx.accountReceivable.updateMany({ where: { saleId: id, status: { in: pendingStatuses } }, data: { status: FinancialStatus.CANCELED, canceledAt: new Date() } });
      if (sale.customerId && pendingCredit.greaterThan(0)) await tx.customer.update({ where: { id: sale.customerId }, data: { openBalance: { decrement: pendingCredit } } });
      for (const movement of sale.cashMovements.filter((item) => !item.reversalOfId)) await tx.cashMovement.create({ data: { companyId: user.companyId, cashRegisterId: movement.cashRegisterId, saleId: id, userId: user.id, category: "SALE_REVERSAL", description: `Estorno venda ${sale.number}`, method: movement.method, amount: movement.amount.negated(), reversalOfId: movement.id } });
      await tx.payment.updateMany({ where: { saleId: id, method: { in: [PaymentMethod.PIX, PaymentMethod.DEBIT_CARD, PaymentMethod.CREDIT_CARD] } }, data: { externalReversalPending: true } });
      await tx.sale.update({ where: { id }, data: { status: SaleStatus.CANCELED, canceledAt: new Date(), cancelReason: dto.reason.trim() } });
      await this.audit(tx, user, "sales.cancel", id, { reason: dto.reason.trim() });
      return this.findSale(tx, user.companyId, id);
    });
  }

  private async replaceItems(tx: Tx, saleId: string, companyId: string, items: SaleItemDto[]) {
    if (!items.length) throw new BadRequestException("Rascunho deve possuir ao menos um item");
    const calculated = await this.calculateItems(tx, companyId, items);
    await tx.saleItem.deleteMany({ where: { saleId } });
    await tx.saleItem.createMany({ data: calculated.map((item) => ({ saleId, productId: item.productId, presentationId: item.presentationId, description: item.description, presentationName: item.presentationName, conversionFactor: item.factor, quantity: item.quantity, baseQuantity: item.baseQuantity, unitPrice: item.unitPrice, costPrice: item.costPrice, discount: item.discount, surcharge: item.surcharge, total: item.total })) });
    const subtotal = money(calculated.reduce((sum, item) => sum.plus(item.gross), D(0)));
    const discountTotal = money(calculated.reduce((sum, item) => sum.plus(item.discount), D(0)));
    const surchargeTotal = money(calculated.reduce((sum, item) => sum.plus(item.surcharge), D(0)));
    await tx.sale.update({ where: { id: saleId }, data: { subtotal, discountTotal, surchargeTotal, total: money(subtotal.minus(discountTotal).plus(surchargeTotal)) } });
  }

  private async calculateItems(tx: Tx, companyId: string, items: SaleItemDto[]) {
    return Promise.all(items.map(async (input) => {
      const product = await tx.product.findFirst({ where: { id: input.productId, companyId, active: true }, include: { unitConversions: true } });
      if (!product) throw new NotFoundException("Produto ou serviÃ§o nÃ£o encontrado");
      const presentation = input.presentationId ? product.unitConversions.find((item) => item.id === input.presentationId && item.active) : undefined;
      if (input.presentationId && !presentation) throw new BadRequestException("ApresentaÃ§Ã£o indisponÃ­vel");
      const line = calculateSaleLine(presentation?.salePrice ?? product.salePrice, input.quantity, presentation?.factorToBase ?? 1, product.costPrice, input.discount ?? 0, input.surcharge ?? 0);
      return { productId: product.id, productType: product.type, presentationId: presentation?.id ?? null, description: product.name, presentationName: presentation?.name ?? null, ...line };
    }));
  }

  private async validatePayments(tx: Tx, companyId: string, customer: { id: string; creditLimit: Prisma.Decimal; openBalance: Prisma.Decimal } | null, payments: CompletePaymentDto[], total: Prisma.Decimal) {
    const applied = money(payments.reduce((sum, item) => sum.plus(item.amount), D(0)));
    if (!applied.equals(total)) throw new BadRequestException("Pagamentos devem somar exatamente o total");
    let change = D(0); let credit = D(0);
    for (const item of payments) {
      const amount = money(item.amount);
      if (!amount.greaterThan(0)) throw new BadRequestException("Pagamento deve ser positivo");
      if (["PIX", "DEBIT_CARD", "CREDIT_CARD"].includes(item.method) && !item.manuallyConfirmed) throw new BadRequestException("PIX e cartÃ£o exigem confirmaÃ§Ã£o manual");
      if (item.method === "CASH") {
        const tendered = money(item.tenderedAmount ?? item.amount);
        change = change.plus(calculateChange(amount, tendered));
      } else if (item.tenderedAmount !== undefined) throw new BadRequestException("Valor entregue aplica-se somente a dinheiro");
      if (item.method === "STORE_CREDIT") credit = credit.plus(amount);
    }
    if (credit.greaterThan(0)) {
      if (!customer) throw new BadRequestException("Fiado exige cliente");
      if (!(await this.moduleEnabled(tx, companyId, "CUSTOMERS")) || !(await this.moduleEnabled(tx, companyId, "FINANCE"))) throw new ForbiddenException("Fiado exige mÃ³dulos CUSTOMERS e FINANCE");
      if (!hasCreditLimit(customer.creditLimit, customer.openBalance, credit)) throw new ConflictException("Limite de crÃ©dito insuficiente");
    }
    return { change: money(change), credit: money(credit) };
  }

  private async createReceivables(tx: Tx, companyId: string, saleId: string, customerId: string, payment: CompletePaymentDto) {
    const count = payment.installments ?? 1;
    const baseDate = payment.firstDueDate ? new Date(payment.firstDueDate) : new Date(Date.now() + 30 * 86400000);
    const installments = splitInstallmentAmounts(payment.amount, count);
    for (let index = 1; index <= count; index++) {
      const installmentAmount = installments[index - 1]!;
      const dueDate = new Date(baseDate); dueDate.setMonth(dueDate.getMonth() + index - 1);
      await tx.accountReceivable.create({ data: { companyId, customerId, saleId, origin: "SALE", amount: installmentAmount, dueDate, status: FinancialStatus.PENDING, paymentMethod: PaymentMethod.STORE_CREDIT, installmentNumber: index, notes: `Parcela ${index}/${count}` } });
    }
  }

  private async requireDraft(tx: Tx, user: CurrentUser, id: string) {
    const draft = await tx.sale.findFirst({ where: { id, companyId: user.companyId, userId: user.id, status: SaleStatus.DRAFT } });
    if (!draft) throw new NotFoundException("Rascunho nÃ£o encontrado ou nÃ£o pertence ao operador");
    return draft;
  }

  private async requireCustomer(tx: Tx, companyId: string, id?: string) {
    if (!id) return null;
    const customer = await tx.customer.findFirst({ where: { id, companyId, status: "ACTIVE" }, select: { id: true, creditLimit: true, openBalance: true } });
    if (!customer) throw new NotFoundException("Cliente nÃ£o encontrado");
    return customer;
  }

  private moduleEnabled(tx: Tx, companyId: string, code: string) { return tx.companyModule.findFirst({ where: { companyId, code, enabled: true } }).then(Boolean); }
  private include() { return { company: { select: { legalName: true, tradeName: true, document: true } }, customer: true, user: { select: { id: true, name: true } }, discountAuthor: { select: { id: true, name: true } }, items: { include: { product: { select: { type: true } } }, orderBy: { id: "asc" as const } }, payments: { orderBy: { createdAt: "asc" as const } }, accountsReceivable: { orderBy: { installmentNumber: "asc" as const } }, cashMovements: { orderBy: { createdAt: "asc" as const } }, inventoryMovements: { orderBy: { createdAt: "asc" as const } } }; }
  private findSale(tx: Tx, companyId: string, id: string) { return tx.sale.findFirstOrThrow({ where: { id, companyId }, include: this.include() }); }
  private audit(tx: Tx, user: CurrentUser, action: string, entityId: string, metadata?: Prisma.InputJsonValue) { return tx.auditLog.create({ data: { companyId: user.companyId, userId: user.id, action, entity: "Sale", entityId, metadata } }); }
  private async serializable<T>(operation: (tx: Tx) => Promise<T>, attempt = 0): Promise<T> {
    try { return await this.prisma.$transaction(operation, { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }); }
    catch (error) { if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2034" && attempt < 2) return this.serializable(operation, attempt + 1); throw error; }
  }
}
