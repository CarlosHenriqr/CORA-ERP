import { ClinicPayoutRuleType } from "@prisma/client";
import { Type } from "class-transformer";
import { IsEnum, IsNumber, IsOptional, IsString, Min } from "class-validator";

export class CreateClinicPayoutRuleDto {
  @IsString()
  professionalId!: string;

  @IsOptional()
  @IsString()
  insuranceId?: string;

  @IsEnum(ClinicPayoutRuleType)
  type!: ClinicPayoutRuleType;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  value!: number;
}
