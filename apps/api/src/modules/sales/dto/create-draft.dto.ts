import { Type } from "class-transformer";
import { IsArray, IsOptional, IsString, ValidateNested } from "class-validator";
import { SaleItemDto } from "./sale-item.dto";

export class CreateDraftDto {
  @IsOptional() @IsString() customerId?: string;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => SaleItemDto)
  items?: SaleItemDto[];
}
