import { moduleCodes, ModuleCode } from "@cora/shared";
import { ArrayUnique, IsArray, IsIn, IsObject, IsOptional } from "class-validator";

export class UpdateCompanyModulesDto {
  @IsArray()
  @ArrayUnique()
  @IsIn([...moduleCodes], { each: true })
  enabledModules!: ModuleCode[];

  @IsOptional()
  @IsObject()
  moduleConfigs?: Record<string, Record<string, string | number | boolean>>;

  @IsOptional()
  @IsArray()
  @ArrayUnique()
  @IsIn([...moduleCodes], { each: true })
  disableConfirmations?: ModuleCode[];
}
