import { moduleCodes, ModuleCode } from "@cora/shared";
import { ArrayUnique, IsArray, IsIn } from "class-validator";

export class UpdateCompanyModulesDto {
  @IsArray()
  @ArrayUnique()
  @IsIn([...moduleCodes], { each: true })
  enabledModules!: ModuleCode[];
}
