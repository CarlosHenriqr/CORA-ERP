import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { createHash, randomBytes } from "crypto";
import { AuditService } from "../audit/audit.service";
import { EmailService } from "../email/email.service";
import { PrismaService } from "../prisma/prisma.service";
import { AcceptInviteDto } from "./dto/accept-invite.dto";
import { LoginDto } from "./dto/login.dto";
import { LogoutDto } from "./dto/logout.dto";
import { RefreshTokenDto } from "./dto/refresh-token.dto";
import { RegisterCompanyDto } from "./dto/register-company.dto";
import { RequestAccessRecoveryDto } from "./dto/request-access-recovery.dto";
import { ResetAccessDto } from "./dto/reset-access.dto";
import { CompanyModulesService } from "../company-modules/company-modules.service";
import { modulePresets } from "@cora/shared";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService,
    private readonly emailService: EmailService,
    private readonly companyModulesService: CompanyModulesService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        memberships: {
          include: {
            company: true,
            role: {
              include: { permissions: { include: { permission: true } } },
            },
          },
        },
      },
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException("Invalid credentials");
    }

    return this.createSession(user.id);
  }

  async refresh(dto: RefreshTokenDto) {
    const tokenHash = this.hashToken(dto.refreshToken);
    const storedToken = await this.prisma.refreshToken.findUnique({
      where: { tokenHash },
    });

    if (
      !storedToken ||
      storedToken.revokedAt ||
      storedToken.expiresAt < new Date()
    ) {
      throw new UnauthorizedException("Invalid refresh token");
    }

    await this.prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });

    return this.createSession(storedToken.userId);
  }

  async logout(dto: LogoutDto) {
    await this.prisma.refreshToken.updateMany({
      where: {
        tokenHash: this.hashToken(dto.refreshToken),
        revokedAt: null,
      },
      data: { revokedAt: new Date() },
    });

    return { status: "ok" };
  }

  async registerCompany(dto: RegisterCompanyDto) {
    if (dto.modulePreset && dto.enabledModules) {
      throw new BadRequestException(
        "Choose a preset or a custom module selection, not both",
      );
    }
    const requestedModules =
      dto.enabledModules ?? modulePresets[dto.modulePreset ?? "COMERCIO"];
    const enabledModules = this.companyModulesService.validate([
      ...requestedModules,
    ]);
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const adminRole = await this.prisma.role.findUniqueOrThrow({
      where: { systemKey: "ADMINISTRADOR" },
    });

    const result = await this.prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          legalName: dto.companyLegalName,
          tradeName: dto.companyTradeName,
          email: dto.email,
        },
      });

      const user = await tx.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          passwordHash,
        },
      });

      await tx.employeeProfile.create({
        data: {
          companyId: company.id,
          userId: user.id,
          roleId: adminRole.id,
        },
      });

      await tx.companyModule.createMany({
        data: enabledModules.map((code) => ({
          companyId: company.id,
          code,
          enabled: true,
        })),
      });

      await tx.auditLog.create({
        data: {
          companyId: company.id,
          userId: user.id,
          action: "company.register",
          entity: "Company",
          entityId: company.id,
        },
      });

      return { company, user };
    });

    return {
      companyId: result.company.id,
      userId: result.user.id,
    };
  }

  async acceptInvite(dto: AcceptInviteDto) {
    const invitation = await this.prisma.invitation.findUniqueOrThrow({
      where: { token: dto.token },
    });

    if (invitation.status !== "PENDING" || invitation.expiresAt < new Date()) {
      throw new BadRequestException("Invitation is not available");
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.$transaction(async (tx) => {
      const acceptedUser = await tx.user.upsert({
        where: { email: invitation.email },
        update: {
          name: invitation.name,
          passwordHash,
          status: "ACTIVE",
        },
        create: {
          email: invitation.email,
          name: invitation.name,
          passwordHash,
          status: "ACTIVE",
        },
      });

      await tx.employeeProfile.upsert({
        where: {
          companyId_userId: {
            companyId: invitation.companyId,
            userId: acceptedUser.id,
          },
        },
        update: { roleId: invitation.roleId, status: "ACTIVE" },
        create: {
          companyId: invitation.companyId,
          userId: acceptedUser.id,
          roleId: invitation.roleId,
          status: "ACTIVE",
        },
      });

      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: "ACCEPTED", acceptedAt: new Date() },
      });

      await tx.auditLog.create({
        data: {
          companyId: invitation.companyId,
          userId: acceptedUser.id,
          action: "users.invite.accept",
          entity: "Invitation",
          entityId: invitation.id,
        },
      });

      return acceptedUser;
    });

    await this.auditService.record({
      companyId: invitation.companyId,
      userId: user.id,
      action: "auth.login_after_invite",
      entity: "User",
      entityId: user.id,
    });

    return { userId: user.id };
  }

  async requestAccessRecovery(dto: RequestAccessRecoveryDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });

    if (user) {
      const token = this.createOpaqueToken();
      await this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: this.hashToken(token),
          expiresAt: new Date(Date.now() + 1000 * 60 * 60),
        },
      });

      await this.emailService.sendPasswordRecovery({
        to: user.email,
        resetUrl: this.buildAppUrl(`/recuperar-acesso?token=${token}`),
      });
    }

    return {
      status: "ok",
      message: "Se o e-mail existir, enviaremos instrucoes de recuperacao.",
    };
  }

  async resetAccess(dto: ResetAccessDto) {
    const token = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: this.hashToken(dto.token) },
    });

    if (!token || token.usedAt || token.expiresAt < new Date()) {
      throw new BadRequestException("Recovery token is not available");
    }

    const passwordHash = await bcrypt.hash(dto.password, 10);

    await this.prisma.$transaction([
      this.prisma.user.update({
        where: { id: token.userId },
        data: { passwordHash, status: "ACTIVE" },
      }),
      this.prisma.passwordResetToken.update({
        where: { id: token.id },
        data: { usedAt: new Date() },
      }),
      this.prisma.refreshToken.updateMany({
        where: { userId: token.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      }),
    ]);

    return { status: "ok" };
  }

  private async createSession(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      include: {
        memberships: {
          where: { status: "ACTIVE", company: { status: "ACTIVE" } },
          include: {
            company: true,
            role: {
              include: { permissions: { include: { permission: true } } },
            },
          },
        },
      },
    });

    const membership = user.memberships[0];
    if (!membership) {
      throw new UnauthorizedException("User has no company");
    }

    const permissions = membership.role.permissions.map(
      ({ permission }) => permission.code,
    );
    const refreshToken = this.createOpaqueToken();
    const modules = await this.companyModulesService.getActiveCodes(
      membership.companyId,
    );

    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: this.hashToken(refreshToken),
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 30),
      },
    });

    return {
      accessToken: await this.jwtService.signAsync({
        sub: user.id,
        companyId: membership.companyId,
        roleId: membership.roleId,
        permissions,
      }),
      refreshToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        companyId: membership.companyId,
        companyName:
          membership.company.tradeName ?? membership.company.legalName,
        permissions,
        modules,
      },
    };
  }

  private createOpaqueToken() {
    return randomBytes(32).toString("hex");
  }

  private hashToken(token: string) {
    return createHash("sha256").update(token).digest("hex");
  }

  private buildAppUrl(path: string) {
    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    return `${appUrl.replace(/\/$/, "")}${path}`;
  }
}
