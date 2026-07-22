import { forwardRef, Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CompanyModuleGuard } from "./company-module.guard";
import { CompanyModulesController } from "./company-modules.controller";
import { CompanyModulesService } from "./company-modules.service";

@Module({
  imports: [forwardRef(() => AuthModule)],
  controllers: [CompanyModulesController],
  providers: [CompanyModulesService, CompanyModuleGuard],
  exports: [CompanyModulesService, CompanyModuleGuard]
})
export class CompanyModulesModule {}
