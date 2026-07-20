import { BadRequestException, Injectable } from "@nestjs/common";
import { randomBytes } from "crypto";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../auth/current-user";
import { EmailService } from "../email/email.service";
import { PrismaService } from "../prisma/prisma.service";
import { InviteUserDto } from "./dto/invite-user.dto";

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
    private readonly emailService: EmailService
  ) {}

  async invite(user: CurrentUser, dto: InviteUserDto) {
    const role = await this.prisma.role.findFirst({
      where: {
        id: dto.roleId,
        OR: [{ companyId: user.companyId }, { companyId: null }]
      }
    });

    if (!role) {
      throw new BadRequestException("Role not available for company");
    }

    const token = randomBytes(32).toString("hex");
    const invitation = await this.prisma.invitation.create({
      data: {
        companyId: user.companyId,
        email: dto.email,
        name: dto.name,
        roleId: role.id,
        token,
        invitedByUserId: user.id,
        expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 24 * 7)
      }
    });

    await this.auditService.record({
      companyId: user.companyId,
      userId: user.id,
      action: "users.invite",
      entity: "Invitation",
      entityId: invitation.id,
      metadata: { email: dto.email, roleId: role.id }
    });

    await this.emailService.sendInvitation({
      to: invitation.email,
      name: invitation.name,
      acceptUrl: this.buildAppUrl(`/aceitar-convite?token=${token}`)
    });

    return {
      id: invitation.id,
      email: invitation.email,
      emailSent: true,
      expiresAt: invitation.expiresAt
    };
  }

  private buildAppUrl(path: string) {
    const appUrl = process.env.APP_URL ?? "http://localhost:3000";
    return `${appUrl.replace(/\/$/, "")}${path}`;
  }
}
