import { Module } from "@nestjs/common";
import { AuthModule } from "../auth/auth.module";
import { CompanyModulesModule } from "../company-modules/company-modules.module";
import { LeadsController } from "./leads.controller";
import { LeadsService } from "./leads.service";

@Module({
  imports: [AuthModule, CompanyModulesModule],
  controllers: [LeadsController],
  providers: [LeadsService],
  exports: [LeadsService],
})
export class LeadsModule {}
