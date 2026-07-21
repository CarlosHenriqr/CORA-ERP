import {
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma } from "@prisma/client";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../auth/current-user";
import {
  normalizeBrazilianDocument,
  normalizeDigits,
  normalizeEmail,
  normalizeText,
} from "../common/normalization";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCustomerDto } from "./dto/create-customer.dto";
import { CustomerQueryDto } from "./dto/customer-query.dto";
import { UpdateCustomerDto } from "./dto/update-customer.dto";

@Injectable()
export class CustomersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(companyId: string, query: CustomerQueryDto) {
    const where: Prisma.CustomerWhereInput = {
      companyId,
      status: query.status ?? "ACTIVE",
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              { document: { contains: normalizeDigits(query.search) } },
              { email: { contains: query.search, mode: "insensitive" } },
              { phone: { contains: normalizeDigits(query.search) } },
            ],
          }
        : {}),
    };
    const skip = (query.page - 1) * query.pageSize;
    const [items, total] = await this.prisma.$transaction([
      this.prisma.customer.findMany({
        where,
        orderBy: { name: "asc" },
        skip,
        take: query.pageSize,
      }),
      this.prisma.customer.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async findOne(companyId: string, id: string) {
    const customer = await this.prisma.customer.findFirst({
      where: { id, companyId },
    });
    if (!customer) {
      throw new NotFoundException("Customer not found");
    }
    return customer;
  }

  async create(user: CurrentUser, dto: CreateCustomerDto) {
    const data = this.normalize(dto);
    await this.ensureDocumentAvailable(user.companyId, data.document);
    const customer = await this.prisma.customer.create({
      data: {
        companyId: user.companyId,
        ...data,
        name: normalizeText(dto.name) as string,
      },
    });
    await this.auditService.record({
      companyId: user.companyId,
      userId: user.id,
      action: "customers.create",
      entity: "Customer",
      entityId: customer.id,
    });
    return customer;
  }

  async update(user: CurrentUser, id: string, dto: UpdateCustomerDto) {
    await this.findOne(user.companyId, id);
    const data = this.normalize(dto);
    await this.ensureDocumentAvailable(user.companyId, data.document, id);
    const customer = await this.prisma.customer.update({ where: { id }, data });
    await this.auditService.record({
      companyId: user.companyId,
      userId: user.id,
      action: "customers.update",
      entity: "Customer",
      entityId: id,
      metadata: dto.status ? { status: dto.status } : undefined,
    });
    return customer;
  }

  private normalize(dto: CreateCustomerDto | UpdateCustomerDto) {
    return {
      ...(dto.name !== undefined
        ? { name: normalizeText(dto.name) as string }
        : {}),
      ...(dto.document !== undefined
        ? { document: normalizeBrazilianDocument(dto.document) ?? null }
        : {}),
      ...(dto.phone !== undefined
        ? { phone: normalizeDigits(dto.phone) ?? null }
        : {}),
      ...(dto.email !== undefined
        ? { email: normalizeEmail(dto.email) ?? null }
        : {}),
      ...(dto.address !== undefined
        ? { address: normalizeText(dto.address) ?? null }
        : {}),
      ...(dto.notes !== undefined
        ? { notes: normalizeText(dto.notes) ?? null }
        : {}),
      ...(dto.creditLimit !== undefined
        ? { creditLimit: dto.creditLimit }
        : {}),
      ...(dto.birthDate !== undefined
        ? { birthDate: new Date(dto.birthDate) }
        : {}),
      ...(dto.isAgeVerified !== undefined
        ? { isAgeVerified: dto.isAgeVerified }
        : {}),
      ...(dto.productPrefs !== undefined
        ? { productPrefs: normalizeText(dto.productPrefs) ?? null }
        : {}),
      ...(dto.storeCreditNote !== undefined
        ? { storeCreditNote: normalizeText(dto.storeCreditNote) ?? null }
        : {}),
      ...(dto instanceof UpdateCustomerDto && dto.status
        ? { status: dto.status }
        : {}),
    };
  }

  private async ensureDocumentAvailable(
    companyId: string,
    document?: string | null,
    id?: string,
  ) {
    if (!document) return;
    const existing = await this.prisma.customer.findFirst({
      where: { companyId, document, ...(id ? { id: { not: id } } : {}) },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException("Customer document already exists");
    }
  }
}
