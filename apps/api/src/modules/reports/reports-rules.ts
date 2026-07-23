import { Prisma } from "@prisma/client";

const D = (value: Prisma.Decimal.Value) => new Prisma.Decimal(value);

export function grossProfit(items: Array<{ total: Prisma.Decimal.Value; costPrice: Prisma.Decimal.Value; baseQuantity: Prisma.Decimal.Value }>) {
  return money(items.reduce((sum, item) => sum.plus(D(item.total).minus(D(item.costPrice).mul(D(item.baseQuantity)))), D(0)));
}

export function averageTicket(total: Prisma.Decimal.Value, count: number) {
  if (count <= 0) return D(0);
  return money(D(total).div(count));
}

export function money(value: Prisma.Decimal.Value) {
  return D(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);
}
