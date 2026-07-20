import { forwardRef, Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { EmailModule } from "../email/email.module";
import { JwtAuthGuard } from "./jwt-auth.guard";
import { PermissionsGuard } from "./permissions.guard";
import { CompanyContextGuard } from "./company-context.guard";
import { CompanyModulesModule } from "../company-modules/company-modules.module";

@Module({
  imports: [
    EmailModule,
    forwardRef(() => CompanyModulesModule),
    JwtModule.register({
      secret: process.env.JWT_SECRET ?? "change-me",
      signOptions: { expiresIn: "15m" }
    })
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtAuthGuard, PermissionsGuard, CompanyContextGuard],
  exports: [
    JwtModule,
    AuthService,
    JwtAuthGuard,
    PermissionsGuard,
    CompanyContextGuard
  ]
})
export class AuthModule {}
