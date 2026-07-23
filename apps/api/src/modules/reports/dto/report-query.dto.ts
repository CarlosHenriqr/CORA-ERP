import { PaymentMethod } from "@prisma/client";
import { Type } from "class-transformer";
import { IsDateString, IsEnum, IsOptional, IsString, Max, Min } from "class-validator";

export class PeriodQueryDto {
  @IsOptional() @IsDateString() from?: string;
  @IsOptional() @IsDateString() to?: string;
}

export class SalesReportQueryDto extends PeriodQueryDto {
  @Type(() => Number) @Min(1) page = 1;
  @Type(() => Number) @Min(1) @Max(100) pageSize = 25;
  @IsOptional() @IsString() userId?: string;
  @IsOptional() @IsEnum(PaymentMethod) paymentMethod?: PaymentMethod;
}
