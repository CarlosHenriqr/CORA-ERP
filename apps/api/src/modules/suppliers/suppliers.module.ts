import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CompanyModulesModule } from "../company-modules/company-modules.module";
import { SuppliersController } from "./suppliers.controller";
import { SuppliersService } from "./suppliers.service";

@Module({
  imports: [AuthModule, CompanyModulesModule],
  controllers: [SuppliersController],
  providers: [SuppliersService],
})
export class SuppliersModule {}
