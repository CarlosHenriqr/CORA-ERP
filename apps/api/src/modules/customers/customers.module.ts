import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CompanyModulesModule } from "../company-modules/company-modules.module";
import { CustomersController } from "./customers.controller";
import { CustomersService } from "./customers.service";

@Module({
  imports: [AuthModule, CompanyModulesModule],
  controllers: [CustomersController],
  providers: [CustomersService],
  exports: [CustomersService],
})
export class CustomersModule {}
