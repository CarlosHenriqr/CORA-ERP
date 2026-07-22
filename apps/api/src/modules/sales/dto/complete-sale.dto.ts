import { Type } from "class-transformer";
import { IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, Matches, Max, Min, ValidateNested } from "class-validator";

const money = /^\d{1,10}(\.\d{1,2})?$/;

export class CompletePaymentDto {
  @IsIn(["CASH", "PIX", "DEBIT_CARD", "CREDIT_CARD", "STORE_CREDIT"])
  method!: "CASH" | "PIX" | "DEBIT_CARD" | "CREDIT_CARD" | "STORE_CREDIT";
  @IsString() @Matches(money) amount!: string;
  @IsOptional() @IsString() @Matches(money) tenderedAmount?: string;
  @IsOptional() @IsString() reference?: string;
  @IsOptional() @IsBoolean() manuallyConfirmed?: boolean;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(24) installments?: number;
  @IsOptional() @IsDateString() firstDueDate?: string;
}
export class CompleteSaleDto {
  @IsArray() @ValidateNested({ each: true }) @Type(() => CompletePaymentDto)
  payments!: CompletePaymentDto[];
}
