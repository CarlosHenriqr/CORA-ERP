import {
  moduleCodes,
  ModuleCode,
  ModulePresetCode,
  modulePresets,
} from "@cora/shared";
import {
  IsArray,
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MinLength,
} from "class-validator";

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

  @IsOptional()
  @IsIn(Object.keys(modulePresets))
  modulePreset?: ModulePresetCode;

  @IsOptional()
  @IsArray()
  @IsIn(moduleCodes, { each: true })
  enabledModules?: ModuleCode[];
}
