import { Body, Controller, Get, Patch, Post, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CompanyContextGuard } from "../auth/company-context.guard";
import { CurrentUser } from "../auth/current-user";
import { GetCurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionsGuard } from "../auth/permissions.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { CompanyModulesService } from "./company-modules.service";
import { ApplyModulePresetDto } from "./dto/apply-module-preset.dto";
import { UpdateCompanyModulesDto } from "./dto/update-company-modules.dto";

@ApiTags("modules")
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, CompanyContextGuard, PermissionsGuard)
@Controller("modules")
export class CompanyModulesController {
  constructor(private readonly companyModulesService: CompanyModulesService) {}

  @Get()
  @RequirePermissions("modules:read")
  findAll(@GetCurrentUser() user: CurrentUser) {
    return this.companyModulesService.getConfiguration(user.companyId);
  }

  @Patch()
  @RequirePermissions("modules:update")
  update(
    @GetCurrentUser() user: CurrentUser,
    @Body() dto: UpdateCompanyModulesDto
  ) {
    return this.companyModulesService.update(
      user,
      dto.enabledModules,
      dto.moduleConfigs,
      dto.disableConfirmations,
    );
  }

  @Post("preset")
  @RequirePermissions("modules:update")
  applyPreset(
    @GetCurrentUser() user: CurrentUser,
    @Body() dto: ApplyModulePresetDto
  ) {
    return this.companyModulesService.applyPreset(user, dto.preset);
  }
}
