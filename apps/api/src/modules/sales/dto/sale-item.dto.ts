import { IsNotEmpty, IsOptional, IsString, Matches } from "class-validator";

const quantity = /^\d{1,9}(\.\d{1,3})?$/;
const money = /^\d{1,10}(\.\d{1,2})?$/;

export class SaleItemDto {
  @IsString() @IsNotEmpty() productId!: string;
  @IsOptional() @IsString() presentationId?: string;
  @IsString() @Matches(quantity) quantity!: string;
  @IsOptional() @IsString() @Matches(money) discount?: string;
  @IsOptional() @IsString() @Matches(money) surcharge?: string;
}
