import { LeadStage } from "@prisma/client";
import { Type } from "class-transformer";
import {
  IsDateString,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
} from "class-validator";

export class CreateLeadDto {
  @IsString() @IsNotEmpty() name!: string;
  @IsOptional() @IsString() companyName?: string;
  @IsOptional() @IsString() document?: string;
  @IsOptional() @IsString() phone?: string;
  @IsOptional() @IsEmail() email?: string;
  @IsOptional() @IsString() source?: string;
  @IsOptional() @IsString() campaign?: string;
  @IsOptional() @IsString() interest?: string;
  @IsOptional() @IsString() priority?: string;
  @IsOptional() @IsString() temperature?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) estimatedValue?: number;
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  probability?: number;
  @IsOptional() @IsEnum(LeadStage) stage?: LeadStage;
  @IsOptional() @IsDateString() nextContactAt?: string;
  @IsOptional() @IsString() assignedToUserId?: string;
  @IsOptional() @IsString() contactPreference?: string;
  @IsOptional() @IsString() consentNotes?: string;
  @IsOptional() @IsString() notes?: string;
}
