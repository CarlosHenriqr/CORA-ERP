import { modulePresets, ModulePresetCode } from "@cora/shared";
import { IsIn } from "class-validator";

export class ApplyModulePresetDto {
  @IsIn(Object.keys(modulePresets))
  preset!: ModulePresetCode;
}
