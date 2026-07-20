import { BadRequestException, Injectable } from "@nestjs/common";
import { randomBytes } from "crypto";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../auth/current-user";
import { PrismaService } from "../prisma/prisma.service";
import { InviteUserDto } from "./dto/invite-user.dto";

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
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

    const invitation = await this.prisma.invitation.create({
      data: {
        companyId: user.companyId,
        email: dto.email,
        name: dto.name,
        roleId: role.id,
        token: randomBytes(32).toString("hex"),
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

    return {
      id: invitation.id,
      email: invitation.email,
      token: invitation.token,
      expiresAt: invitation.expiresAt
    };
  }
}
