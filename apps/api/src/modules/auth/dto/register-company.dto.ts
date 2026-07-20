import { IsEmail, IsString, MinLength } from "class-validator";

export class RegisterCompanyDto {
  @IsString()
  companyLegalName!: string;

  @IsString()
  companyTradeName!: string;

  @IsEmail()
  email!: string;

  @IsString()
  name!: string;

  @IsString()
  @MinLength(8)
  password!: string;
}
