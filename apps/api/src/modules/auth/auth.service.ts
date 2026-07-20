import { BadRequestException, UnauthorizedException } from "@nestjs/common";
import { Injectable } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import * as bcrypt from "bcrypt";
import { AuditService } from "../audit/audit.service";
import { PrismaService } from "../prisma/prisma.service";
import { AcceptInviteDto } from "./dto/accept-invite.dto";
import { LoginDto } from "./dto/login.dto";
import { RegisterCompanyDto } from "./dto/register-company.dto";

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly auditService: AuditService
  ) {}

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: dto.email },
      include: {
        memberships: {
          include: {
            company: true,
            role: { include: { permissions: { include: { permission: true } } } }
          }
        }
      }
    });

    if (!user || !user.passwordHash) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException("Invalid credentials");
    }

    const membership = user.memberships[0];
    if (!membership) {
      throw new UnauthorizedException("User has no company");
    }

    const permissions = membership.role.permissions.map(
      ({ permission }) => permission.code
    );

    return {
      accessToken: await this.jwtService.signAsync({
        sub: user.id,
        companyId: membership.companyId,
        roleId: membership.roleId,
        permissions
      }),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        companyId: membership.companyId,
        companyName: membership.company.tradeName ?? membership.company.legalName,
        permissions
      }
    };
  }

  async registerCompany(dto: RegisterCompanyDto) {
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const adminRole = await this.prisma.role.findUniqueOrThrow({
      where: { systemKey: "ADMINISTRADOR" }
    });

    const result = await this.prisma.$transaction(async (tx) => {
      const company = await tx.company.create({
        data: {
          legalName: dto.companyLegalName,
          tradeName: dto.companyTradeName,
          email: dto.email
        }
      });

      const user = await tx.user.create({
        data: {
          name: dto.name,
          email: dto.email,
          passwordHash
        }
      });

      await tx.employeeProfile.create({
        data: {
          companyId: company.id,
          userId: user.id,
          roleId: adminRole.id
        }
      });

      await tx.auditLog.create({
        data: {
          companyId: company.id,
          userId: user.id,
          action: "company.register",
          entity: "Company",
          entityId: company.id
        }
      });

      return { company, user };
    });

    return {
      companyId: result.company.id,
      userId: result.user.id
    };
  }

  async acceptInvite(dto: AcceptInviteDto) {
    const invitation = await this.prisma.invitation.findUniqueOrThrow({
      where: { token: dto.token }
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
          status: "ACTIVE"
        },
        create: {
          email: invitation.email,
          name: invitation.name,
          passwordHash,
          status: "ACTIVE"
        }
      });

      await tx.employeeProfile.upsert({
        where: {
          companyId_userId: {
            companyId: invitation.companyId,
            userId: acceptedUser.id
          }
        },
        update: { roleId: invitation.roleId, status: "ACTIVE" },
        create: {
          companyId: invitation.companyId,
          userId: acceptedUser.id,
          roleId: invitation.roleId,
          status: "ACTIVE"
        }
      });

      await tx.invitation.update({
        where: { id: invitation.id },
        data: { status: "ACCEPTED", acceptedAt: new Date() }
      });

      await tx.auditLog.create({
        data: {
          companyId: invitation.companyId,
          userId: acceptedUser.id,
          action: "users.invite.accept",
          entity: "Invitation",
          entityId: invitation.id
        }
      });

      return acceptedUser;
    });

    await this.auditService.record({
      companyId: invitation.companyId,
      userId: user.id,
      action: "auth.login_after_invite",
      entity: "User",
      entityId: user.id
    });

    return { userId: user.id };
  }
}
