import { IsBoolean, IsEmail, IsOptional, IsString } from "class-validator";

export class SupplierContactDto {
  @IsString()
  name!: string;

  @IsOptional()
  @IsString()
  role?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsBoolean()
  primary?: boolean;
}
