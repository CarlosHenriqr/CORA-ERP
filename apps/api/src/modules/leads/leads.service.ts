import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { LeadActivityType, LeadStage, Prisma } from "@prisma/client";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../auth/current-user";
import {
  normalizeDigits,
  normalizeEmail,
  normalizeText,
} from "../common/normalization";
import { PrismaService } from "../prisma/prisma.service";
import { ChangeStageDto } from "./dto/change-stage.dto";
import { ConvertLeadDto } from "./dto/convert-lead.dto";
import { CreateActivityDto } from "./dto/create-activity.dto";
import { CreateLeadDto } from "./dto/create-lead.dto";
import { LeadQueryDto } from "./dto/lead-query.dto";
import { UpdateLeadDto } from "./dto/update-lead.dto";

@Injectable()
export class LeadsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async findAll(companyId: string, query: LeadQueryDto) {
    const now = new Date();
    const where: Prisma.LeadWhereInput = {
      companyId,
      active: query.active,
      ...(query.stage ? { stage: query.stage } : {}),
      ...(query.assignedToUserId
        ? { assignedToUserId: query.assignedToUserId }
        : {}),
      ...(query.overdue
        ? {
            activities: {
              some: {
                type: LeadActivityType.TASK,
                scheduledAt: { lt: now },
                completedAt: null,
              },
            },
          }
        : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              { companyName: { contains: query.search, mode: "insensitive" } },
              { email: { contains: query.search, mode: "insensitive" } },
              { phone: { contains: normalizeDigits(query.search) } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.lead.findMany({
        where,
        include: {
          assignedTo: { select: { id: true, name: true, email: true } },
          convertedCustomer: { select: { id: true, name: true } },
          activities: {
            where: { type: LeadActivityType.TASK, completedAt: null },
            orderBy: { scheduledAt: "asc" },
            take: 3,
          },
        },
        orderBy: [{ nextContactAt: "asc" }, { updatedAt: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.lead.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async dashboard(companyId: string, assignedToUserId?: string) {
    const where = {
      companyId,
      active: true,
      ...(assignedToUserId ? { assignedToUserId } : {}),
    };
    const [byStage, overdueTasks, totalValue] = await Promise.all([
      this.prisma.lead.groupBy({
        by: ["stage"],
        where,
        _count: true,
        _sum: { estimatedValue: true },
      }),
      this.prisma.leadActivity.count({
        where: {
          companyId,
          userId: assignedToUserId,
          type: LeadActivityType.TASK,
          scheduledAt: { lt: new Date() },
          completedAt: null,
        },
      }),
      this.prisma.lead.aggregate({ where, _sum: { estimatedValue: true } }),
    ]);
    return {
      byStage,
      overdueTasks,
      totalEstimatedValue: totalValue._sum.estimatedValue ?? 0,
    };
  }

  async listResponsibles(companyId: string) {
    const employees = await this.prisma.employeeProfile.findMany({
      where: { companyId, status: "ACTIVE" },
      include: { user: { select: { id: true, name: true, email: true } } },
      orderBy: { user: { name: "asc" } },
    });
    return employees.map((employee) => employee.user);
  }

  async findOne(companyId: string, id: string) {
    const lead = await this.prisma.lead.findFirst({
      where: { id, companyId },
      include: {
        assignedTo: { select: { id: true, name: true, email: true } },
        convertedCustomer: true,
        activities: { orderBy: { createdAt: "desc" } },
      },
    });
    if (!lead) throw new NotFoundException("Lead not found");
    return lead;
  }

  async create(user: CurrentUser, dto: CreateLeadDto) {
    await this.validateAssignee(user.companyId, dto.assignedToUserId);
    const lead = await this.prisma.lead.create({
      data: {
        companyId: user.companyId,
        ...this.data(dto),
        name: normalizeText(dto.name) as string,
      },
    });
    await this.record(user, "leads.create", lead.id);
    return lead;
  }

  async update(user: CurrentUser, id: string, dto: UpdateLeadDto) {
    const existing = await this.findOne(user.companyId, id);
    await this.validateAssignee(user.companyId, dto.assignedToUserId);
    if (dto.stage === LeadStage.LOST)
      throw new BadRequestException(
        "Use the stage endpoint and provide a loss reason",
      );
    const lead = await this.prisma.lead.update({
      where: { id: existing.id },
      data: {
        ...this.data(dto),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
      },
    });
    await this.record(user, "leads.update", id);
    return lead;
  }

  async changeStage(user: CurrentUser, id: string, dto: ChangeStageDto) {
    await this.findOne(user.companyId, id);
    if (dto.stage === LeadStage.LOST && !normalizeText(dto.lostReason))
      throw new BadRequestException("Loss reason is required");
    const lead = await this.prisma.lead.update({
      where: { id },
      data: {
        stage: dto.stage,
        lostReason:
          dto.stage === LeadStage.LOST ? normalizeText(dto.lostReason) : null,
        activities: {
          create: {
            companyId: user.companyId,
            userId: user.id,
            type: LeadActivityType.STAGE_CHANGE,
            description: dto.notes ?? `Stage changed to ${dto.stage}`,
          },
        },
      },
    });
    await this.record(user, "leads.stage.update", id, {
      stage: dto.stage,
      lostReason: dto.lostReason,
    });
    return lead;
  }

  async addActivity(user: CurrentUser, leadId: string, dto: CreateActivityDto) {
    await this.findOne(user.companyId, leadId);
    const activity = await this.prisma.leadActivity.create({
      data: {
        companyId: user.companyId,
        leadId,
        userId: user.id,
        type: dto.type,
        description: normalizeText(dto.description) as string,
        scheduledAt: dto.scheduledAt ? new Date(dto.scheduledAt) : undefined,
        completedAt: dto.completedAt ? new Date(dto.completedAt) : undefined,
      },
    });
    await this.record(user, "leads.activity.create", leadId, {
      activityId: activity.id,
      type: dto.type,
    });
    return activity;
  }

  async completeActivity(
    user: CurrentUser,
    leadId: string,
    activityId: string,
  ) {
    await this.findOne(user.companyId, leadId);
    const activity = await this.prisma.leadActivity.findFirst({
      where: { id: activityId, leadId, companyId: user.companyId },
    });
    if (!activity) throw new NotFoundException("Activity not found");
    return this.prisma.leadActivity.update({
      where: { id: activityId },
      data: { completedAt: new Date() },
    });
  }

  async convert(user: CurrentUser, id: string, dto: ConvertLeadDto) {
    const lead = await this.findOne(user.companyId, id);
    if (lead.convertedCustomerId)
      throw new ConflictException("Lead already converted");
    let customerId = dto.customerId;
    if (customerId) {
      const customer = await this.prisma.customer.findFirst({
        where: { id: customerId, companyId: user.companyId },
      });
      if (!customer) throw new NotFoundException("Customer not found");
    } else {
      const duplicate = await this.prisma.customer.findFirst({
        where: {
          companyId: user.companyId,
          OR: [
            ...(lead.document ? [{ document: lead.document }] : []),
            ...(lead.email ? [{ email: lead.email }] : []),
            ...(lead.phone ? [{ phone: lead.phone }] : []),
          ],
        },
      });
      if (duplicate)
        throw new ConflictException(
          `Possible customer duplicate: ${duplicate.id}; send customerId to link it`,
        );
    }
    const converted = await this.prisma.$transaction(async (tx) => {
      if (!customerId) {
        const customer = await tx.customer.create({
          data: {
            companyId: user.companyId,
            name: lead.name,
            document: lead.document,
            phone: lead.phone,
            email: lead.email,
            notes: lead.notes,
          },
        });
        customerId = customer.id;
      }
      return tx.lead.update({
        where: { id },
        data: {
          stage: LeadStage.WON,
          convertedAt: new Date(),
          convertedCustomerId: customerId,
          activities: {
            create: {
              companyId: user.companyId,
              userId: user.id,
              type: LeadActivityType.CONVERSION,
              description: `Converted to customer ${customerId}`,
            },
          },
        },
        include: { convertedCustomer: true, activities: true },
      });
    });
    await this.record(user, "leads.convert", id, { customerId });
    return converted;
  }

  private data(dto: CreateLeadDto | UpdateLeadDto) {
    return {
      ...(dto.name !== undefined
        ? { name: normalizeText(dto.name) as string }
        : {}),
      ...(dto.companyName !== undefined
        ? { companyName: normalizeText(dto.companyName) }
        : {}),
      ...(dto.document !== undefined
        ? { document: normalizeDigits(dto.document) }
        : {}),
      ...(dto.phone !== undefined ? { phone: normalizeDigits(dto.phone) } : {}),
      ...(dto.email !== undefined ? { email: normalizeEmail(dto.email) } : {}),
      ...(dto.source !== undefined
        ? { source: normalizeText(dto.source) }
        : {}),
      ...(dto.campaign !== undefined
        ? { campaign: normalizeText(dto.campaign) }
        : {}),
      ...(dto.interest !== undefined
        ? { interest: normalizeText(dto.interest) }
        : {}),
      ...(dto.priority !== undefined
        ? { priority: normalizeText(dto.priority) }
        : {}),
      ...(dto.temperature !== undefined
        ? { temperature: normalizeText(dto.temperature) }
        : {}),
      ...(dto.estimatedValue !== undefined
        ? { estimatedValue: dto.estimatedValue }
        : {}),
      ...(dto.probability !== undefined
        ? { probability: dto.probability }
        : {}),
      ...(dto.stage !== undefined ? { stage: dto.stage } : {}),
      ...(dto.nextContactAt !== undefined
        ? { nextContactAt: new Date(dto.nextContactAt) }
        : {}),
      ...(dto.assignedToUserId !== undefined
        ? { assignedToUserId: dto.assignedToUserId || null }
        : {}),
      ...(dto.contactPreference !== undefined
        ? { contactPreference: normalizeText(dto.contactPreference) }
        : {}),
      ...(dto.consentNotes !== undefined
        ? { consentNotes: normalizeText(dto.consentNotes) }
        : {}),
      ...(dto.notes !== undefined ? { notes: normalizeText(dto.notes) } : {}),
    };
  }

  private async validateAssignee(companyId: string, userId?: string) {
    if (!userId) return;
    const employee = await this.prisma.employeeProfile.findUnique({
      where: { companyId_userId: { companyId, userId } },
    });
    if (!employee || employee.status !== "ACTIVE")
      throw new BadRequestException("Assignee is not active in this company");
  }

  private record(
    user: CurrentUser,
    action: string,
    entityId: string,
    metadata?: Prisma.InputJsonValue,
  ) {
    return this.audit.record({
      companyId: user.companyId,
      userId: user.id,
      action,
      entity: "Lead",
      entityId,
      metadata,
    });
  }
}
