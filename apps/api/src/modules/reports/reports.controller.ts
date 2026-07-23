import { Controller, Get, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CompanyContextGuard } from "../auth/company-context.guard";
import { GetCurrentUser } from "../auth/current-user.decorator";
import { CurrentUser } from "../auth/current-user";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionsGuard } from "../auth/permissions.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { CompanyModuleGuard } from "../company-modules/company-module.guard";
import { RequireModule } from "../company-modules/required-module.decorator";
import { PeriodQueryDto, SalesReportQueryDto } from "./dto/report-query.dto";
import { ReportsService } from "./reports.service";

@ApiTags("reports")
@ApiBearerAuth()
@RequireModule("REPORTS")
@UseGuards(JwtAuthGuard, CompanyContextGuard, PermissionsGuard, CompanyModuleGuard)
@Controller("reports")
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get("dashboard") @RequirePermissions("reports:read")
  dashboard(@GetCurrentUser() user: CurrentUser, @Query() query: PeriodQueryDto) { return this.reports.dashboard(user.companyId, query); }

  @Get("sales") @RequirePermissions("reports:read")
  sales(@GetCurrentUser() user: CurrentUser, @Query() query: SalesReportQueryDto) { return this.reports.sales(user.companyId, query); }

  @Get("inventory/low-stock") @RequirePermissions("reports:read")
  inventory(@GetCurrentUser() user: CurrentUser) { return this.reports.inventory(user.companyId); }

  @Get("finance") @RequirePermissions("reports:read")
  finance(@GetCurrentUser() user: CurrentUser, @Query() query: PeriodQueryDto) { return this.reports.finance(user.companyId, query); }
}
