import { Type } from "class-transformer";
import { IsArray, IsOptional, IsString, ValidateNested } from "class-validator";
import { SaleItemDto } from "./sale-item.dto";

export class UpdateDraftDto {
  @IsOptional() @IsString() customerId?: string | null;
  @IsOptional() @IsArray() @ValidateNested({ each: true }) @Type(() => SaleItemDto)
  items?: SaleItemDto[];
}
