import { Body, Controller, Post } from "@nestjs/common";
import { ApiTags } from "@nestjs/swagger";
import { AuthService } from "./auth.service";
import { AcceptInviteDto } from "./dto/accept-invite.dto";
import { LoginDto } from "./dto/login.dto";
import { LogoutDto } from "./dto/logout.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { RegisterCompanyDto } from "./dto/register-company.dto";
import { RequestAccessRecoveryDto } from "./dto/request-access-recovery.dto";
import { ResetAccessDto } from "./dto/reset-access.dto";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post("login")
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Post("refresh")
  refresh(@Body() dto: RefreshTokenDto) {
    return this.authService.refresh(dto);
  }

  @Post("logout")
  logout(@Body() dto: LogoutDto) {
    return this.authService.logout(dto);
  }

  @Post("register-company")
  registerCompany(@Body() dto: RegisterCompanyDto) {
    return this.authService.registerCompany(dto);
  }

  @Post("accept-invite")
  acceptInvite(@Body() dto: AcceptInviteDto) {
    return this.authService.acceptInvite(dto);
  }

  @Post("access-recovery")
  requestAccessRecovery(@Body() dto: RequestAccessRecoveryDto) {
    return this.authService.requestAccessRecovery(dto);
  }

  @Post("access-recovery/reset")
  resetAccess(@Body() dto: ResetAccessDto) {
    return this.authService.resetAccess(dto);
  }
}
