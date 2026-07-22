import { PartialType } from "@nestjs/swagger";
import { IsBoolean, IsOptional } from "class-validator";
import { CreateLeadDto } from "./create-lead.dto";

export class UpdateLeadDto extends PartialType(CreateLeadDto) {
  @IsOptional() @IsBoolean() active?: boolean;
}
