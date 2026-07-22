import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CompanyModulesModule } from "../company-modules/company-modules.module";
import { CatalogController } from "./catalog.controller";
import { CatalogService } from "./catalog.service";

@Module({
  imports: [AuthModule, CompanyModulesModule],
  controllers: [CatalogController],
  providers: [CatalogService],
})
export class CatalogModule {}
