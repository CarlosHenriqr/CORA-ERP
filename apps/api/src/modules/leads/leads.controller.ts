import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CompanyContextGuard } from "../auth/company-context.guard";
import { CurrentUser } from "../auth/current-user";
import { GetCurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionsGuard } from "../auth/permissions.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { CompanyModuleGuard } from "../company-modules/company-module.guard";
import { RequireModule } from "../company-modules/required-module.decorator";
import { ChangeStageDto } from "./dto/change-stage.dto";
import { ConvertLeadDto } from "./dto/convert-lead.dto";
import { CreateActivityDto } from "./dto/create-activity.dto";
import { CreateLeadDto } from "./dto/create-lead.dto";
import { LeadQueryDto } from "./dto/lead-query.dto";
import { UpdateLeadDto } from "./dto/update-lead.dto";
import { LeadsService } from "./leads.service";

@ApiTags("leads")
@ApiBearerAuth()
@RequireModule("CRM")
@UseGuards(
  JwtAuthGuard,
  CompanyContextGuard,
  PermissionsGuard,
  CompanyModuleGuard,
)
@Controller("leads")
export class LeadsController {
  constructor(private readonly service: LeadsService) {}
  @Get() @RequirePermissions("leads:read") findAll(
    @GetCurrentUser() user: CurrentUser,
    @Query() query: LeadQueryDto,
  ) {
    return this.service.findAll(user.companyId, query);
  }
  @Get("dashboard") @RequirePermissions("leads:read") dashboard(
    @GetCurrentUser() user: CurrentUser,
    @Query("assignedToUserId") assigned?: string,
  ) {
    return this.service.dashboard(user.companyId, assigned);
  }
  @Get("responsibles") @RequirePermissions("leads:read") responsibles(
    @GetCurrentUser() user: CurrentUser,
  ) {
    return this.service.listResponsibles(user.companyId);
  }
  @Get(":id") @RequirePermissions("leads:read") findOne(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
  ) {
    return this.service.findOne(user.companyId, id);
  }
  @Post() @RequirePermissions("leads:create") create(
    @GetCurrentUser() user: CurrentUser,
    @Body() dto: CreateLeadDto,
  ) {
    return this.service.create(user, dto);
  }
  @Patch(":id") @RequirePermissions("leads:update") update(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: UpdateLeadDto,
  ) {
    return this.service.update(user, id, dto);
  }
  @Post(":id/stage") @RequirePermissions("leads:update") stage(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: ChangeStageDto,
  ) {
    return this.service.changeStage(user, id, dto);
  }
  @Post(":id/activities") @RequirePermissions("leads:update") activity(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: CreateActivityDto,
  ) {
    return this.service.addActivity(user, id, dto);
  }
  @Patch(":id/activities/:activityId/complete")
  @RequirePermissions("leads:update")
  complete(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Param("activityId") activityId: string,
  ) {
    return this.service.completeActivity(user, id, activityId);
  }
  @Post(":id/convert") @RequirePermissions("leads:convert") convert(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: ConvertLeadDto,
  ) {
    return this.service.convert(user, id, dto);
  }
}
