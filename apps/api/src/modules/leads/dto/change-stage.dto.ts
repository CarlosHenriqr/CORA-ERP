import { LeadStage } from "@prisma/client";
import {
  IsEnum,
  IsOptional,
  IsString,
  ValidateIf,
  IsNotEmpty,
} from "class-validator";

export class ChangeStageDto {
  @IsEnum(LeadStage) stage!: LeadStage;
  @ValidateIf((value) => value.stage === LeadStage.LOST)
  @IsString()
  @IsNotEmpty()
  lostReason?: string;
  @IsOptional() @IsString() notes?: string;
}
