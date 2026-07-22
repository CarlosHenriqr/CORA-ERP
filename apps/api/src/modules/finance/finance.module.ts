import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CompanyModulesModule } from "../company-modules/company-modules.module";
import { FinanceController } from "./finance.controller";
import { FinanceService } from "./finance.service";

@Module({ imports: [AuthModule, CompanyModulesModule], controllers: [FinanceController], providers: [FinanceService] })
export class FinanceModule {}
