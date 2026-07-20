import { Body, Controller, Get, Patch, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { GetCurrentUser } from "../auth/current-user.decorator";
import { CurrentUser } from "../auth/current-user";
import { CompanyContextGuard } from "../auth/company-context.guard";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionsGuard } from "../auth/permissions.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { CompaniesService } from "./companies.service";
import { UpdateCompanyDto } from "./dto/update-company.dto";

@ApiTags("companies")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CompanyContextGuard, PermissionsGuard)
@Controller("companies")
export class CompaniesController {
  constructor(private readonly companiesService: CompaniesService) {}

  @Get("me")
  @RequirePermissions("company:read")
  findCurrent(@GetCurrentUser() user: CurrentUser) {
    return this.companiesService.findById(user.companyId);
  }

  @Patch("me")
  @RequirePermissions("company:update")
  updateCurrent(
    @GetCurrentUser() user: CurrentUser,
    @Body() dto: UpdateCompanyDto
  ) {
    return this.companiesService.update(user, dto);
  }
}
