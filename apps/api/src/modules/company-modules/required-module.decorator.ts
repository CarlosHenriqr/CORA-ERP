import { SetMetadata } from "@nestjs/common";
import { ModuleCode } from "@cora/shared";

export const REQUIRED_MODULE_KEY = "requiredModule";

export const RequireModule = (module: ModuleCode) =>
  SetMetadata(REQUIRED_MODULE_KEY, module);
