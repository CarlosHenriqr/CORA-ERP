import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import {
  ClinicAppointmentStatus,
  ClinicPayoutRule,
  ClinicPayoutRuleType,
  ClinicPayoutStatus,
  Prisma,
  ProductType,
} from "@prisma/client";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../auth/current-user";
import { PrismaService } from "../prisma/prisma.service";
import { ClinicAppointmentQueryDto } from "./dto/clinic-appointment-query.dto";
import { CreateClinicAppointmentDto } from "./dto/create-clinic-appointment.dto";
import { CreateClinicInsuranceDto } from "./dto/create-clinic-insurance.dto";
import { CreateClinicPayoutRuleDto } from "./dto/create-clinic-payout-rule.dto";
import { CreateClinicProfessionalDto } from "./dto/create-clinic-professional.dto";
import { CreateClinicRoomDto } from "./dto/create-clinic-room.dto";
import { UpdateClinicAppointmentStatusDto } from "./dto/update-clinic-appointment-status.dto";

const activeScheduleStatuses: ClinicAppointmentStatus[] = [
  ClinicAppointmentStatus.SCHEDULED,
  ClinicAppointmentStatus.CONFIRMED,
  ClinicAppointmentStatus.CHECKED_IN,
  ClinicAppointmentStatus.COMPLETED,
];

@Injectable()
export class ClinicService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async overview(companyId: string) {
    await this.ensureDefaultInsurance(companyId);
    const [professionals, insurances, rooms, appointments, payoutRules, pending] =
      await Promise.all([
        this.prisma.clinicProfessional.findMany({
          where: { companyId, active: true },
          orderBy: { name: "asc" },
        }),
        this.prisma.clinicInsurance.findMany({
          where: { companyId, active: true },
          orderBy: [{ isDefault: "desc" }, { name: "asc" }],
        }),
        this.prisma.clinicRoom.findMany({
          where: { companyId, active: true },
          orderBy: { name: "asc" },
        }),
        this.findAppointments(companyId, {}),
        this.listPayoutRules(companyId),
        this.prisma.clinicAppointment.count({
          where: {
            companyId,
            payoutStatus: ClinicPayoutStatus.PENDING_CONFIGURATION,
          },
        }),
      ]);

    return {
      professionals,
      insurances,
      rooms,
      appointments,
      payoutRules,
      pendingPayoutConfiguration: pending,
    };
  }

  listProfessionals(companyId: string) {
    return this.prisma.clinicProfessional.findMany({
      where: { companyId, active: true },
      orderBy: { name: "asc" },
    });
  }

  async createProfessional(user: CurrentUser, dto: CreateClinicProfessionalDto) {
    const item = await this.prisma.clinicProfessional.create({
      data: {
        companyId: user.companyId,
        name: dto.name.trim(),
        document: dto.document?.trim(),
        council: dto.council?.trim(),
        specialty: dto.specialty?.trim(),
      },
    });
    await this.audit(user, "clinic.professional.create", "ClinicProfessional", item.id);
    return item;
  }

  async listInsurances(companyId: string) {
    await this.ensureDefaultInsurance(companyId);
    return this.prisma.clinicInsurance.findMany({
      where: { companyId, active: true },
      orderBy: [{ isDefault: "desc" }, { name: "asc" }],
    });
  }

  async createInsurance(user: CurrentUser, dto: CreateClinicInsuranceDto) {
    const item = await this.prisma.$transaction(async (tx) => {
      if (dto.isDefault) {
        await tx.clinicInsurance.updateMany({
          where: { companyId: user.companyId, active: true },
          data: { isDefault: false },
        });
      }
      return tx.clinicInsurance.create({
        data: {
          companyId: user.companyId,
          name: dto.name.trim(),
          isDefault: dto.isDefault ?? false,
        },
      });
    });
    await this.audit(user, "clinic.insurance.create", "ClinicInsurance", item.id);
    return item;
  }

  listRooms(companyId: string) {
    return this.prisma.clinicRoom.findMany({
      where: { companyId, active: true },
      orderBy: { name: "asc" },
    });
  }

  async createRoom(user: CurrentUser, dto: CreateClinicRoomDto) {
    const item = await this.prisma.clinicRoom.create({
      data: { companyId: user.companyId, name: dto.name.trim() },
    });
    await this.audit(user, "clinic.room.create", "ClinicRoom", item.id);
    return item;
  }

  listPayoutRules(companyId: string) {
    return this.prisma.clinicPayoutRule.findMany({
      where: { companyId, active: true },
      include: { professional: true, insurance: true },
      orderBy: [{ createdAt: "desc" }],
    });
  }

  async createPayoutRule(user: CurrentUser, dto: CreateClinicPayoutRuleDto) {
    await this.assertProfessional(user.companyId, dto.professionalId);
    if (dto.insuranceId) await this.assertInsurance(user.companyId, dto.insuranceId);

    const existing = await this.prisma.clinicPayoutRule.findFirst({
      where: {
        companyId: user.companyId,
        professionalId: dto.professionalId,
        insuranceId: dto.insuranceId ?? null,
        active: true,
      },
    });

    const data = {
      type: dto.type,
      value: new Prisma.Decimal(dto.value),
    };
    const item = existing
      ? await this.prisma.clinicPayoutRule.update({
          where: { id: existing.id },
          data,
        })
      : await this.prisma.clinicPayoutRule.create({
          data: {
            companyId: user.companyId,
            professionalId: dto.professionalId,
            insuranceId: dto.insuranceId,
            ...data,
          },
        });

    await this.resolvePendingPayouts(user.companyId, dto.professionalId);
    await this.audit(user, "clinic.payoutRule.upsert", "ClinicPayoutRule", item.id);
    return item;
  }

  findAppointments(companyId: string, query: ClinicAppointmentQueryDto) {
    const where: Prisma.ClinicAppointmentWhereInput = { companyId };
    if (query.from || query.to) {
      where.scheduledStart = {};
      if (query.from) where.scheduledStart.gte = new Date(query.from);
      if (query.to) where.scheduledStart.lte = new Date(query.to);
    }
    if (query.status) where.status = query.status as ClinicAppointmentStatus;
    return this.prisma.clinicAppointment.findMany({
      where,
      include: {
        patient: true,
        professional: true,
        room: true,
        insurance: true,
        service: true,
        payoutRule: true,
      },
      orderBy: { scheduledStart: "asc" },
      take: 100,
    });
  }

  async createAppointment(user: CurrentUser, dto: CreateClinicAppointmentDto) {
    const start = new Date(dto.scheduledStart);
    const end = new Date(dto.scheduledEnd);
    if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end <= start) {
      throw new BadRequestException("Horario invalido");
    }

    await this.assertCustomer(user.companyId, dto.patientId);
    await this.assertProfessional(user.companyId, dto.professionalId);
    await this.assertInsurance(user.companyId, dto.insuranceId);
    if (dto.roomId) await this.assertRoom(user.companyId, dto.roomId);
    await this.assertService(user.companyId, dto.serviceId);
    await this.assertNoConflict(user.companyId, dto.professionalId, dto.roomId, start, end);

    const item = await this.prisma.clinicAppointment.create({
      data: {
        companyId: user.companyId,
        patientId: dto.patientId,
        professionalId: dto.professionalId,
        roomId: dto.roomId,
        insuranceId: dto.insuranceId,
        serviceId: dto.serviceId,
        scheduledStart: start,
        scheduledEnd: end,
        price: new Prisma.Decimal(dto.price),
      },
    });
    await this.audit(user, "clinic.appointment.create", "ClinicAppointment", item.id);
    return item;
  }

  async updateAppointmentStatus(
    user: CurrentUser,
    id: string,
    dto: UpdateClinicAppointmentStatusDto,
  ) {
    const current = await this.prisma.clinicAppointment.findFirst({
      where: { id, companyId: user.companyId },
    });
    if (!current) throw new NotFoundException("Agendamento nao encontrado");

    let data: Prisma.ClinicAppointmentUpdateInput = {
      status: dto.status,
      cancelReason: dto.cancelReason,
    };

    if (dto.status === ClinicAppointmentStatus.COMPLETED) {
      const payout = await this.calculatePayout(
        user.companyId,
        current.professionalId,
        current.insuranceId,
        current.price,
      );
      data = {
        ...data,
        completedAt: new Date(),
        payoutAmount: payout.amount,
        payoutStatus: payout.status,
        payoutRule: payout.ruleId ? { connect: { id: payout.ruleId } } : { disconnect: true },
      };
    }

    if (
      dto.status === ClinicAppointmentStatus.NO_SHOW ||
      dto.status === ClinicAppointmentStatus.CANCELED
    ) {
      data = {
        ...data,
        payoutAmount: null,
        payoutStatus: ClinicPayoutStatus.NOT_APPLICABLE,
        payoutRule: { disconnect: true },
      };
    }

    const item = await this.prisma.clinicAppointment.update({
      where: { id },
      data,
    });
    await this.audit(user, "clinic.appointment.status", "ClinicAppointment", item.id);
    return item;
  }

  async ensureDefaultInsurance(companyId: string) {
    const existingDefault = await this.prisma.clinicInsurance.findFirst({
      where: { companyId, isDefault: true, active: true },
    });
    if (existingDefault) return existingDefault;

    const particular = await this.prisma.clinicInsurance.findFirst({
      where: { companyId, name: "Particular", active: true },
    });
    if (particular) {
      return this.prisma.clinicInsurance.update({
        where: { id: particular.id },
        data: { isDefault: true },
      });
    }

    return this.prisma.clinicInsurance.create({
      data: { companyId, name: "Particular", isDefault: true },
    });
  }

  private async calculatePayout(
    companyId: string,
    professionalId: string,
    insuranceId: string,
    price: Prisma.Decimal,
  ) {
    const rule =
      (await this.findRule(companyId, professionalId, insuranceId)) ??
      (await this.findRule(companyId, professionalId, null));

    if (!rule) {
      return {
        status: ClinicPayoutStatus.PENDING_CONFIGURATION,
        amount: null,
        ruleId: null,
      };
    }

    const amount =
      rule.type === ClinicPayoutRuleType.PERCENTAGE
        ? price.mul(rule.value).div(100).toDecimalPlaces(2)
        : rule.value.toDecimalPlaces(2);

    return {
      status: ClinicPayoutStatus.CALCULATED,
      amount,
      ruleId: rule.id,
    };
  }

  private findRule(
    companyId: string,
    professionalId: string,
    insuranceId: string | null,
  ): Promise<ClinicPayoutRule | null> {
    return this.prisma.clinicPayoutRule.findFirst({
      where: { companyId, professionalId, insuranceId, active: true },
      orderBy: { updatedAt: "desc" },
    });
  }

  private async resolvePendingPayouts(companyId: string, professionalId: string) {
    const pending = await this.prisma.clinicAppointment.findMany({
      where: {
        companyId,
        professionalId,
        status: ClinicAppointmentStatus.COMPLETED,
        payoutStatus: ClinicPayoutStatus.PENDING_CONFIGURATION,
      },
    });

    for (const appointment of pending) {
      const payout = await this.calculatePayout(
        companyId,
        appointment.professionalId,
        appointment.insuranceId,
        appointment.price,
      );
      if (payout.status !== ClinicPayoutStatus.CALCULATED) continue;
      await this.prisma.clinicAppointment.update({
        where: { id: appointment.id },
        data: {
          payoutAmount: payout.amount,
          payoutStatus: payout.status,
          payoutRuleId: payout.ruleId,
        },
      });
    }
  }

  private async assertNoConflict(
    companyId: string,
    professionalId: string,
    roomId: string | undefined,
    start: Date,
    end: Date,
  ) {
    const conflict = await this.prisma.clinicAppointment.findFirst({
      where: {
        companyId,
        status: { in: activeScheduleStatuses },
        scheduledStart: { lt: end },
        scheduledEnd: { gt: start },
        OR: [
          { professionalId },
          ...(roomId ? [{ roomId }] : []),
        ],
      },
    });
    if (conflict) {
      throw new ConflictException("Horario conflita com profissional ou sala");
    }
  }

  private async assertCustomer(companyId: string, id: string) {
    const item = await this.prisma.customer.findFirst({ where: { id, companyId } });
    if (!item) throw new NotFoundException("Paciente/cliente nao encontrado");
  }

  private async assertProfessional(companyId: string, id: string) {
    const item = await this.prisma.clinicProfessional.findFirst({
      where: { id, companyId, active: true },
    });
    if (!item) throw new NotFoundException("Profissional nao encontrado");
  }

  private async assertInsurance(companyId: string, id: string) {
    const item = await this.prisma.clinicInsurance.findFirst({
      where: { id, companyId, active: true },
    });
    if (!item) throw new NotFoundException("Convenio nao encontrado");
  }

  private async assertRoom(companyId: string, id: string) {
    const item = await this.prisma.clinicRoom.findFirst({
      where: { id, companyId, active: true },
    });
    if (!item) throw new NotFoundException("Sala nao encontrada");
  }

  private async assertService(companyId: string, id: string) {
    const item = await this.prisma.product.findFirst({
      where: { id, companyId, active: true, type: ProductType.SERVICE },
    });
    if (!item) throw new NotFoundException("Servico nao encontrado");
  }

  private audit(user: CurrentUser, action: string, entity: string, entityId: string) {
    return this.auditService.record({
      companyId: user.companyId,
      userId: user.id,
      action,
      entity,
      entityId,
    });
  }
}
