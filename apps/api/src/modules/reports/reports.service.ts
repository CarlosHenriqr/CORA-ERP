import { BadRequestException, Injectable } from "@nestjs/common";
import { FinancialStatus, Prisma, ProductType, SaleStatus } from "@prisma/client";
import { PrismaService } from "../prisma/prisma.service";
import { PeriodQueryDto, SalesReportQueryDto } from "./dto/report-query.dto";
import { averageTicket, grossProfit, money } from "./reports-rules";

type Range = { gte: Date; lte: Date };
const D = (value: Prisma.Decimal.Value) => new Prisma.Decimal(value);

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async dashboard(companyId: string, query: PeriodQueryDto) {
    await this.refreshOverdue(companyId);
    const period = this.range(query);
    const today = this.dayRange(new Date());
    const month = this.monthRange(new Date());
    const [periodSales, todaySales, monthSales, payables, receivables, overdueReceivables, lowStock] = await this.prisma.$transaction([
      this.completedSales(companyId, period),
      this.completedSales(companyId, today),
      this.completedSales(companyId, month),
      this.prisma.accountPayable.findMany({ where: { companyId, status: { in: [FinancialStatus.PENDING, FinancialStatus.OVERDUE] } }, select: { amount: true, paidAmount: true } }),
      this.prisma.accountReceivable.findMany({ where: { companyId, status: { in: [FinancialStatus.PENDING, FinancialStatus.OVERDUE] } }, select: { amount: true, receivedAmount: true } }),
      this.prisma.accountReceivable.findMany({ where: { companyId, status: FinancialStatus.OVERDUE }, select: { amount: true, receivedAmount: true } }),
      this.prisma.product.findMany({ where: { companyId, type: ProductType.PRODUCT, active: true, minimumStock: { gt: 0 } }, select: { stockQuantity: true, minimumStock: true } }),
    ]);
    const periodTotal = this.sum(periodSales.map((sale) => sale.total));
    const monthTotal = this.sum(monthSales.map((sale) => sale.total));
    return {
      period: { from: period.gte.toISOString(), to: period.lte.toISOString() },
      salesToday: this.sum(todaySales.map((sale) => sale.total)),
      revenueMonth: monthTotal,
      salesPeriod: periodTotal,
      ticketAverage: averageTicket(periodTotal, periodSales.length),
      grossProfit: grossProfit(periodSales.flatMap((sale) => sale.items)),
      payablesOpen: this.sum(payables.map((item) => item.amount.minus(item.paidAmount))),
      receivablesOpen: this.sum(receivables.map((item) => item.amount.minus(item.receivedAmount))),
      overdueReceivables: this.sum(overdueReceivables.map((item) => item.amount.minus(item.receivedAmount))),
      overdueReceivablesCount: overdueReceivables.length,
      lowStockCount: lowStock.filter((item) => item.stockQuantity.lessThanOrEqualTo(item.minimumStock)).length,
    };
  }

  async sales(companyId: string, query: SalesReportQueryDto) {
    const period = this.range(query);
    const where: Prisma.SaleWhereInput = {
      companyId,
      status: SaleStatus.COMPLETED,
      completedAt: period,
      ...(query.userId ? { userId: query.userId } : {}),
      ...(query.paymentMethod ? { payments: { some: { method: query.paymentMethod } } } : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.sale.findMany({
        where,
        include: { customer: { select: { name: true } }, user: { select: { id: true, name: true } }, payments: true, items: true },
        orderBy: [{ completedAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.sale.count({ where }),
    ]);
    const totals = {
      revenue: this.sum(items.map((item) => item.total)),
      grossProfit: grossProfit(items.flatMap((item) => item.items)),
      ticketAverage: averageTicket(this.sum(items.map((item) => item.total)), items.length),
    };
    return { items, total, page: query.page, pageSize: query.pageSize, totals };
  }

  async inventory(companyId: string) {
    const products = await this.prisma.product.findMany({
      where: { companyId, type: ProductType.PRODUCT, active: true, minimumStock: { gt: 0 } },
      select: { id: true, name: true, internalCode: true, stockQuantity: true, minimumStock: true },
      orderBy: { name: "asc" },
    });
    return { items: products.filter((item) => item.stockQuantity.lessThanOrEqualTo(item.minimumStock)) };
  }

  async finance(companyId: string, query: PeriodQueryDto) {
    await this.refreshOverdue(companyId);
    const period = this.range(query);
    const [payables, receivables, cash] = await this.prisma.$transaction([
      this.prisma.accountPayable.findMany({ where: { companyId, dueDate: period }, include: { financialCategory: true } }),
      this.prisma.accountReceivable.findMany({ where: { companyId, dueDate: period }, include: { customer: { select: { name: true } }, financialCategory: true } }),
      this.prisma.cashMovement.findMany({ where: { companyId, createdAt: period }, orderBy: { createdAt: "desc" } }),
    ]);
    return {
      period: { from: period.gte.toISOString(), to: period.lte.toISOString() },
      payables,
      receivables,
      cash,
      totals: {
        payablesOpen: this.sum(payables.filter((item) => item.status !== FinancialStatus.CANCELED).map((item) => item.amount.minus(item.paidAmount))),
        receivablesOpen: this.sum(receivables.filter((item) => item.status !== FinancialStatus.CANCELED).map((item) => item.amount.minus(item.receivedAmount))),
        overdueReceivables: this.sum(receivables.filter((item) => item.status === FinancialStatus.OVERDUE).map((item) => item.amount.minus(item.receivedAmount))),
        cashIn: this.sum(cash.filter((item) => item.amount.greaterThan(0)).map((item) => item.amount)),
        cashOut: this.sum(cash.filter((item) => item.amount.lessThan(0)).map((item) => item.amount.abs())),
      },
    };
  }

  private completedSales(companyId: string, completedAt: Range) {
    return this.prisma.sale.findMany({ where: { companyId, status: SaleStatus.COMPLETED, completedAt }, include: { items: true } });
  }

  private range(query: PeriodQueryDto): Range {
    const from = query.from ? new Date(query.from) : this.monthRange(new Date()).gte;
    const to = query.to ? new Date(query.to) : this.dayRange(new Date()).lte;
    const gte = this.startOfDay(from);
    const lte = this.endOfDay(to);
    if (Number.isNaN(gte.getTime()) || Number.isNaN(lte.getTime()) || gte > lte) throw new BadRequestException("Periodo invalido");
    return { gte, lte };
  }

  private dayRange(date: Date): Range { return { gte: this.startOfDay(date), lte: this.endOfDay(date) }; }
  private monthRange(date: Date): Range { return { gte: new Date(date.getFullYear(), date.getMonth(), 1, 0, 0, 0, 0), lte: this.endOfDay(date) }; }
  private startOfDay(date: Date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 0, 0, 0, 0); }
  private endOfDay(date: Date) { return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999); }
  private sum(values: Prisma.Decimal.Value[]) { return money(values.reduce<Prisma.Decimal>((sum, value) => sum.plus(D(value)), D(0))); }
  private refreshOverdue(companyId: string) {
    return this.prisma.accountReceivable.updateMany({ where: { companyId, status: FinancialStatus.PENDING, dueDate: { lt: new Date() } }, data: { status: FinancialStatus.OVERDUE } });
  }
}
