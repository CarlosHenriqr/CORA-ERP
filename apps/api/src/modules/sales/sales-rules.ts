import { BadRequestException } from "@nestjs/common";
import { Prisma } from "@prisma/client";

export const decimal = (value: Prisma.Decimal.Value) => new Prisma.Decimal(value);
export const roundMoney = (value: Prisma.Decimal.Value) => decimal(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

export function calculateSaleLine(unitPrice: Prisma.Decimal.Value, quantity: Prisma.Decimal.Value, factor: Prisma.Decimal.Value, costPrice: Prisma.Decimal.Value, discount: Prisma.Decimal.Value = 0, surcharge: Prisma.Decimal.Value = 0) {
  const parsedQuantity = decimal(quantity);
  if (!parsedQuantity.greaterThan(0) || parsedQuantity.decimalPlaces() > 3) throw new BadRequestException("Quantidade invÃ¡lida");
  const gross = roundMoney(decimal(unitPrice).times(parsedQuantity));
  const parsedDiscount = roundMoney(discount);
  const parsedSurcharge = roundMoney(surcharge);
  if (parsedDiscount.isNegative() || parsedDiscount.greaterThan(gross)) throw new BadRequestException("Desconto nÃ£o pode superar subtotal do item");
  if (parsedSurcharge.isNegative()) throw new BadRequestException("AcrÃ©scimo invÃ¡lido");
  return { quantity: parsedQuantity, factor: decimal(factor), baseQuantity: parsedQuantity.times(factor), unitPrice: roundMoney(unitPrice), costPrice: roundMoney(decimal(costPrice).times(factor)), gross, discount: parsedDiscount, surcharge: parsedSurcharge, total: roundMoney(gross.minus(parsedDiscount).plus(parsedSurcharge)) };
}

export function calculateChange(applied: Prisma.Decimal.Value, tendered: Prisma.Decimal.Value) {
  const difference = roundMoney(decimal(tendered).minus(applied));
  if (difference.isNegative()) throw new BadRequestException("Valor entregue em dinheiro insuficiente");
  return difference;
}

export function splitInstallmentAmounts(total: Prisma.Decimal.Value, count: number) {
  if (!Number.isInteger(count) || count < 1 || count > 24) throw new BadRequestException("Parcelas invÃ¡lidas");
  const amount = roundMoney(total); const normal = roundMoney(amount.dividedBy(count)); let allocated = decimal(0);
  return Array.from({ length: count }, (_, index) => { const part = index === count - 1 ? roundMoney(amount.minus(allocated)) : normal; allocated = allocated.plus(part); return part; });
}

export const hasCreditLimit = (limit: Prisma.Decimal.Value, open: Prisma.Decimal.Value, requested: Prisma.Decimal.Value) => decimal(open).plus(requested).lessThanOrEqualTo(limit);
