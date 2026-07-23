import { Body, Controller, Get, Param, Patch, Post, Query, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiTags } from "@nestjs/swagger";
import { CompanyContextGuard } from "../auth/company-context.guard";
import { CurrentUser } from "../auth/current-user";
import { GetCurrentUser } from "../auth/current-user.decorator";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { PermissionsGuard } from "../auth/permissions.guard";
import { RequirePermissions } from "../auth/permissions.decorator";
import { CompanyModuleGuard } from "../company-modules/company-module.guard";
import { RequireModule } from "../company-modules/required-module.decorator";
import { ClinicService } from "./clinic.service";
import { ClinicAppointmentQueryDto } from "./dto/clinic-appointment-query.dto";
import { CreateClinicAppointmentDto } from "./dto/create-clinic-appointment.dto";
import { CreateClinicInsuranceDto } from "./dto/create-clinic-insurance.dto";
import { CreateClinicPayoutRuleDto } from "./dto/create-clinic-payout-rule.dto";
import { CreateClinicProfessionalDto } from "./dto/create-clinic-professional.dto";
import { CreateClinicRoomDto } from "./dto/create-clinic-room.dto";
import { UpdateClinicAppointmentStatusDto } from "./dto/update-clinic-appointment-status.dto";

@ApiTags("clinic")
@ApiBearerAuth()
@RequireModule("CLINIC")
@UseGuards(JwtAuthGuard, CompanyContextGuard, PermissionsGuard, CompanyModuleGuard)
@Controller("clinic")
export class ClinicController {
  constructor(private readonly clinicService: ClinicService) {}

  @Get()
  @RequirePermissions("clinic:read")
  overview(@GetCurrentUser() user: CurrentUser) {
    return this.clinicService.overview(user.companyId);
  }

  @Get("professionals")
  @RequirePermissions("clinic:read")
  professionals(@GetCurrentUser() user: CurrentUser) {
    return this.clinicService.listProfessionals(user.companyId);
  }

  @Post("professionals")
  @RequirePermissions("clinic:manage")
  createProfessional(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateClinicProfessionalDto) {
    return this.clinicService.createProfessional(user, dto);
  }

  @Get("insurances")
  @RequirePermissions("clinic:read")
  insurances(@GetCurrentUser() user: CurrentUser) {
    return this.clinicService.listInsurances(user.companyId);
  }

  @Post("insurances")
  @RequirePermissions("clinic:manage")
  createInsurance(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateClinicInsuranceDto) {
    return this.clinicService.createInsurance(user, dto);
  }

  @Get("rooms")
  @RequirePermissions("clinic:read")
  rooms(@GetCurrentUser() user: CurrentUser) {
    return this.clinicService.listRooms(user.companyId);
  }

  @Post("rooms")
  @RequirePermissions("clinic:manage")
  createRoom(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateClinicRoomDto) {
    return this.clinicService.createRoom(user, dto);
  }

  @Get("payout-rules")
  @RequirePermissions("payouts:read")
  payoutRules(@GetCurrentUser() user: CurrentUser) {
    return this.clinicService.listPayoutRules(user.companyId);
  }

  @Post("payout-rules")
  @RequirePermissions("payouts:manage")
  createPayoutRule(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateClinicPayoutRuleDto) {
    return this.clinicService.createPayoutRule(user, dto);
  }

  @Get("appointments")
  @RequirePermissions("clinic:read")
  appointments(@GetCurrentUser() user: CurrentUser, @Query() query: ClinicAppointmentQueryDto) {
    return this.clinicService.findAppointments(user.companyId, query);
  }

  @Post("appointments")
  @RequirePermissions("clinic:manage")
  createAppointment(@GetCurrentUser() user: CurrentUser, @Body() dto: CreateClinicAppointmentDto) {
    return this.clinicService.createAppointment(user, dto);
  }

  @Patch("appointments/:id/status")
  @RequirePermissions("clinic:manage")
  updateStatus(
    @GetCurrentUser() user: CurrentUser,
    @Param("id") id: string,
    @Body() dto: UpdateClinicAppointmentStatusDto,
  ) {
    return this.clinicService.updateAppointmentStatus(user, id, dto);
  }
}
