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
import { CreateSupplierDto } from "./dto/create-supplier.dto";
import { SupplierContactDto } from "./dto/supplier-contact.dto";
import { SupplierQueryDto } from "./dto/supplier-query.dto";
import { UpdateSupplierDto } from "./dto/update-supplier.dto";

@Injectable()
export class SuppliersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async findAll(companyId: string, query: SupplierQueryDto) {
    const where: Prisma.SupplierWhereInput = {
      companyId,
      active: query.active,
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              { document: { contains: normalizeDigits(query.search) } },
              { email: { contains: query.search, mode: "insensitive" } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.supplier.findMany({
        where,
        include: {
          contacts: { orderBy: [{ primary: "desc" }, { name: "asc" }] },
        },
        orderBy: { name: "asc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.supplier.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async findOne(companyId: string, id: string) {
    const supplier = await this.prisma.supplier.findFirst({
      where: { id, companyId },
      include: { contacts: true },
    });
    if (!supplier) throw new NotFoundException("Supplier not found");
    return supplier;
  }

  async create(user: CurrentUser, dto: CreateSupplierDto) {
    const document = normalizeBrazilianDocument(dto.document);
    await this.ensureDocumentAvailable(user.companyId, document);
    const supplier = await this.prisma.supplier.create({
      data: {
        companyId: user.companyId,
        name: normalizeText(dto.name) as string,
        document,
        phone: normalizeDigits(dto.phone),
        email: normalizeEmail(dto.email),
        address: normalizeText(dto.address),
        notes: normalizeText(dto.notes),
        contacts: dto.contacts?.length
          ? {
              create: dto.contacts.map((contact) =>
                this.contactData(user.companyId, contact),
              ),
            }
          : undefined,
      },
      include: { contacts: true },
    });
    await this.record(user, supplier.id, "suppliers.create");
    return supplier;
  }

  async update(user: CurrentUser, id: string, dto: UpdateSupplierDto) {
    await this.findOne(user.companyId, id);
    const document =
      dto.document === undefined
        ? undefined
        : (normalizeBrazilianDocument(dto.document) ?? null);
    await this.ensureDocumentAvailable(user.companyId, document, id);
    const supplier = await this.prisma.$transaction(async (tx) => {
      if (dto.contacts) {
        await tx.supplierContact.deleteMany({
          where: { supplierId: id, companyId: user.companyId },
        });
      }
      return tx.supplier.update({
        where: { id },
        data: {
          ...(dto.name !== undefined
            ? { name: normalizeText(dto.name) as string }
            : {}),
          ...(document !== undefined ? { document } : {}),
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
          ...(dto.active !== undefined ? { active: dto.active } : {}),
          ...(dto.contacts
            ? {
                contacts: {
                  create: dto.contacts.map((contact) =>
                    this.contactData(user.companyId, contact),
                  ),
                },
              }
            : {}),
        },
        include: { contacts: true },
      });
    });
    await this.record(user, id, "suppliers.update");
    return supplier;
  }

  private contactData(companyId: string, contact: SupplierContactDto) {
    return {
      companyId,
      name: normalizeText(contact.name) as string,
      role: normalizeText(contact.role),
      phone: normalizeDigits(contact.phone),
      email: normalizeEmail(contact.email),
      primary: contact.primary ?? false,
    };
  }

  private async ensureDocumentAvailable(
    companyId: string,
    document?: string | null,
    id?: string,
  ) {
    if (!document) return;
    const existing = await this.prisma.supplier.findFirst({
      where: { companyId, document, ...(id ? { id: { not: id } } : {}) },
      select: { id: true },
    });
    if (existing)
      throw new ConflictException("Supplier document already exists");
  }

  private record(user: CurrentUser, id: string, action: string) {
    return this.auditService.record({
      companyId: user.companyId,
      userId: user.id,
      action,
      entity: "Supplier",
      entityId: id,
    });
  }
}
