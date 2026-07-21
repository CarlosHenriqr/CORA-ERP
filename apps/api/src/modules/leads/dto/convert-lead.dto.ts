import { IsOptional, IsString } from "class-validator";

export class ConvertLeadDto {
  @IsOptional() @IsString() customerId?: string;
}
