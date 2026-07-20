import { Injectable, NotFoundException } from "@nestjs/common";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../auth/current-user";
import { PrismaService } from "../prisma/prisma.service";
import { UpdateCompanyDto } from "./dto/update-company.dto";

@Injectable()
export class CompaniesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService
  ) {}

  async findById(companyId: string) {
    const company = await this.prisma.company.findUnique({
      where: { id: companyId }
    });

    if (!company) {
      throw new NotFoundException("Company not found");
    }

    return company;
  }

  async update(user: CurrentUser, dto: UpdateCompanyDto) {
    const company = await this.prisma.company.update({
      where: { id: user.companyId },
      data: dto
    });

    await this.auditService.record({
      companyId: user.companyId,
      userId: user.id,
      action: "company.update",
      entity: "Company",
      entityId: user.companyId
    });

    return company;
  }
}
