import { BadRequestException } from "@nestjs/common";
import { FinancialStatus, Prisma } from "@prisma/client";

export const money = (value: Prisma.Decimal.Value) => new Prisma.Decimal(value).toDecimalPlaces(2, Prisma.Decimal.ROUND_HALF_UP);

export function remaining(total: Prisma.Decimal.Value, settled: Prisma.Decimal.Value) {
  const value = money(money(total).minus(money(settled)));
  return value.isNegative() ? money(0) : value;
}

export function validateSettlement(total: Prisma.Decimal.Value, settled: Prisma.Decimal.Value, amount: Prisma.Decimal.Value) {
  const parsed = money(amount);
  if (!parsed.greaterThan(0)) throw new BadRequestException("Valor deve ser positivo");
  if (parsed.greaterThan(remaining(total, settled))) throw new BadRequestException("Valor supera o saldo pendente");
  return parsed;
}

export function accountStatus(total: Prisma.Decimal.Value, settled: Prisma.Decimal.Value, dueDate: Date, now = new Date()): FinancialStatus {
  if (remaining(total, settled).equals(0)) return FinancialStatus.PAID;
  return dueDate.getTime() < now.getTime() ? FinancialStatus.OVERDUE : FinancialStatus.PENDING;
}

export function expectedCash(opening: Prisma.Decimal.Value, movements: Array<Prisma.Decimal.Value>) {
  let total = money(opening);
  for (const value of movements) total = total.plus(value);
  return money(total);
}
