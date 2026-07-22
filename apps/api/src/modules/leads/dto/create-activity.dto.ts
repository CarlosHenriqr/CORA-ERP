import { LeadActivityType } from "@prisma/client";
import {
  IsDateString,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
} from "class-validator";

export class CreateActivityDto {
  @IsEnum(LeadActivityType) type!: LeadActivityType;
  @IsString() @IsNotEmpty() description!: string;
  @IsOptional() @IsDateString() scheduledAt?: string;
  @IsOptional() @IsDateString() completedAt?: string;
}
