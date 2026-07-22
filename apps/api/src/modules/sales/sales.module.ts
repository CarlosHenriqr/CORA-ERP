import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CompanyModulesModule } from "../company-modules/company-modules.module";
import { SalesController } from "./sales.controller";
import { SalesService } from "./sales.service";

@Module({
  imports: [AuthModule, CompanyModulesModule],
  controllers: [SalesController],
  providers: [SalesService],
  exports: [SalesService],
})
export class SalesModule {}
