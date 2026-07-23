import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { AuditModule } from "./audit/audit.module";
import { AuthModule } from "./auth/auth.module";
import { CompaniesModule } from "./companies/companies.module";
import { CompanyModulesModule } from "./company-modules/company-modules.module";
import { EmailModule } from "./email/email.module";
import { HealthModule } from "./health/health.module";
import { PrismaModule } from "./prisma/prisma.module";
import { UsersModule } from "./users/users.module";
import { CatalogModule } from "./catalog/catalog.module";
import { CustomersModule } from "./customers/customers.module";
import { LeadsModule } from "./leads/leads.module";
import { SuppliersModule } from "./suppliers/suppliers.module";
import { InventoryModule } from "./inventory/inventory.module";
import { SalesModule } from "./sales/sales.module";
import { FinanceModule } from "./finance/finance.module";
import { ReportsModule } from "./reports/reports.module";
import { ClinicModule } from "./clinic/clinic.module";

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuditModule,
    EmailModule,
    AuthModule,
    CompaniesModule,
    CompanyModulesModule,
    HealthModule,
    UsersModule,
    CustomersModule,
    SuppliersModule,
    CatalogModule,
    LeadsModule,
    InventoryModule,
    SalesModule,
    FinanceModule,
    ReportsModule,
    ClinicModule,
  ],
})
export class AppModule {}
