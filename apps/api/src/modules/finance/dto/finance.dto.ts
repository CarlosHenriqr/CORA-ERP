import { PaymentMethod, FinancialCategoryType, FinancialStatus } from "@prisma/client";
import { Type } from "class-transformer";
import { IsDateString, IsEnum, IsIn, IsNotEmpty, IsOptional, IsString, Matches, Max, MaxLength, Min } from "class-validator";

const MONEY = /^\d{1,10}\.\d{2}$/;

export class FinanceQueryDto {
  @Type(() => Number) @Min(1) page = 1;
  @Type(() => Number) @Min(1) @Max(100) pageSize = 25;
  @IsOptional() @IsEnum(FinancialStatus) status?: FinancialStatus;
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
}

export class CreateFinancialCategoryDto {
  @IsString() @IsNotEmpty() @MaxLength(80) name!: string;
  @IsEnum(FinancialCategoryType) type!: FinancialCategoryType;
}

export class CreatePayableDto {
  @IsOptional() @IsString() supplierId?: string;
  @IsOptional() @IsString() categoryId?: string;
  @IsString() @IsNotEmpty() @MaxLength(160) description!: string;
  @Matches(MONEY) amount!: string;
  @IsDateString() dueDate!: string;
  @IsOptional() @IsString() @MaxLength(80) recurrence?: string;
  @IsOptional() @Type(() => Number) @Min(2) @Max(60) recurrenceCount?: number;
  @IsOptional() @IsString() @MaxLength(1000) notes?: string;
}

export class SettleAccountDto {
  @Matches(MONEY) amount!: string;
  @IsEnum(PaymentMethod) method!: PaymentMethod;
  @IsOptional() @IsString() @MaxLength(500) notes?: string;
}

export class CancelFinancialDto {
  @IsString() @IsNotEmpty() @MaxLength(500) reason!: string;
}

export class OpenCashRegisterDto { @Matches(MONEY) openingBalance!: string; }
export class CloseCashRegisterDto { @Matches(MONEY) closingBalance!: string; }

export class CreateCashMovementDto {
  @IsIn(["IN", "OUT"]) type!: "IN" | "OUT";
  @Matches(MONEY) amount!: string;
  @IsOptional() @IsEnum(PaymentMethod) method?: PaymentMethod;
  @IsString() @IsNotEmpty() @MaxLength(160) description!: string;
}
