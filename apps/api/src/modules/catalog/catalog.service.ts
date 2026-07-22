import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { Prisma, ProductType } from "@prisma/client";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../auth/current-user";
import {
  normalizeCode,
  normalizeDigits,
  normalizeText,
} from "../common/normalization";
import { PrismaService } from "../prisma/prisma.service";
import { CreateCategoryDto } from "./dto/create-category.dto";
import { CreatePresentationDto } from "./dto/create-presentation.dto";
import { CreateProductDto } from "./dto/create-product.dto";
import { CreateUnitDto } from "./dto/create-unit.dto";
import { ProductQueryDto } from "./dto/product-query.dto";
import { UpdateCategoryDto } from "./dto/update-category.dto";
import { UpdateProductDto } from "./dto/update-product.dto";
import { UpdateUnitDto } from "./dto/update-unit.dto";

@Injectable()
export class CatalogService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  listCategories(companyId: string) {
    return this.prisma.productCategory.findMany({
      where: { companyId },
      orderBy: { name: "asc" },
    });
  }

  async createCategory(user: CurrentUser, dto: CreateCategoryDto) {
    const name = normalizeText(dto.name) as string;
    const duplicate = await this.prisma.productCategory.findFirst({
      where: {
        companyId: user.companyId,
        name: { equals: name, mode: "insensitive" },
      },
    });
    if (duplicate) throw new ConflictException("Category name already exists");
    const category = await this.prisma.productCategory.create({
      data: { companyId: user.companyId, name },
    });
    await this.record(
      user,
      "categories.create",
      "ProductCategory",
      category.id,
    );
    return category;
  }

  async updateCategory(user: CurrentUser, id: string, dto: UpdateCategoryDto) {
    await this.requireCategory(user.companyId, id);
    const category = await this.prisma.productCategory.update({
      where: { id },
      data: {
        ...(dto.name !== undefined
          ? { name: normalizeText(dto.name) as string }
          : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
      },
    });
    await this.record(user, "categories.update", "ProductCategory", id);
    return category;
  }

  listUnits(companyId: string) {
    return this.prisma.unitOfMeasure.findMany({
      where: { companyId },
      orderBy: { code: "asc" },
    });
  }

  async createUnit(user: CurrentUser, dto: CreateUnitDto) {
    const code = normalizeCode(dto.code) as string;
    const duplicate = await this.prisma.unitOfMeasure.findUnique({
      where: { companyId_code: { companyId: user.companyId, code } },
    });
    if (duplicate) throw new ConflictException("Unit code already exists");
    const unit = await this.prisma.unitOfMeasure.create({
      data: {
        companyId: user.companyId,
        code,
        name: normalizeText(dto.name) as string,
        decimals: dto.decimals,
      },
    });
    await this.record(user, "units.create", "UnitOfMeasure", unit.id);
    return unit;
  }

  async updateUnit(user: CurrentUser, id: string, dto: UpdateUnitDto) {
    const existing = await this.prisma.unitOfMeasure.findFirst({
      where: { id, companyId: user.companyId },
    });
    if (!existing) throw new NotFoundException("Unit not found");
    const unit = await this.prisma.unitOfMeasure.update({
      where: { id },
      data: {
        ...(dto.code !== undefined
          ? { code: normalizeCode(dto.code) as string }
          : {}),
        ...(dto.name !== undefined
          ? { name: normalizeText(dto.name) as string }
          : {}),
        ...(dto.decimals !== undefined ? { decimals: dto.decimals } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
      },
    });
    await this.record(user, "units.update", "UnitOfMeasure", id);
    return unit;
  }

  async findProducts(companyId: string, query: ProductQueryDto) {
    const where: Prisma.ProductWhereInput = {
      companyId,
      active: query.active,
      ...(query.type ? { type: query.type } : {}),
      ...(query.categoryId ? { categoryId: query.categoryId } : {}),
      ...(query.search
        ? {
            OR: [
              { name: { contains: query.search, mode: "insensitive" } },
              { internalCode: { contains: normalizeCode(query.search) } },
              { barcode: { contains: normalizeDigits(query.search) } },
            ],
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        include: {
          category: true,
          supplier: true,
          unitOfMeasure: true,
          unitConversions: {
            where: { active: true },
            orderBy: { name: "asc" },
          },
        },
        orderBy: { name: "asc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async findProduct(companyId: string, id: string) {
    const product = await this.prisma.product.findFirst({
      where: { id, companyId },
      include: {
        category: true,
        supplier: true,
        unitOfMeasure: true,
        unitConversions: true,
      },
    });
    if (!product) throw new NotFoundException("Product not found");
    return product;
  }

  async createProduct(user: CurrentUser, dto: CreateProductDto) {
    await this.validateReferences(user.companyId, dto);
    if (dto.type === ProductType.PRODUCT && !dto.unitId) {
      throw new BadRequestException("A stock product requires a base unit");
    }
    const normalized = this.productData(dto);
    await this.ensureCodesAvailable(
      user.companyId,
      normalized.internalCode,
      normalized.barcode,
    );
    await this.ensureBarcodeCodesAvailable(user.companyId, [
      normalized.barcode,
      ...(dto.presentations ?? []).map((item) => normalizeDigits(item.barcode)),
    ]);
    const product = await this.prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          companyId: user.companyId,
          ...normalized,
          name: normalizeText(dto.name) as string,
          unitConversions: dto.presentations?.length
            ? { create: dto.presentations.map((item) => this.presentationData(user.companyId, item)) }
            : undefined,
        },
        include: { unitConversions: true, category: true, supplier: true, unitOfMeasure: true },
      });
      await this.replaceBarcodes(tx, user.companyId, created);
      return created;
    });
    await this.record(user, "products.create", "Product", product.id);
    return product;
  }

  async updateProduct(user: CurrentUser, id: string, dto: UpdateProductDto) {
    const existing = await this.findProduct(user.companyId, id);
    await this.validateReferences(user.companyId, dto);
    const effectiveType = dto.type ?? existing.type;
    const effectiveUnit =
      dto.unitId === undefined ? existing.unitId : dto.unitId;
    if (effectiveType === ProductType.PRODUCT && !effectiveUnit) {
      throw new BadRequestException("A stock product requires a base unit");
    }
    const normalized = this.productData(dto, existing.type);
    await this.ensureCodesAvailable(
      user.companyId,
      normalized.internalCode,
      normalized.barcode,
      id,
    );
    await this.ensureBarcodeCodesAvailable(
      user.companyId,
      [normalized.barcode, ...(dto.presentations ?? existing.unitConversions).map((item) => normalizeDigits(item.barcode))],
      id,
    );
    const product = await this.prisma.$transaction(async (tx) => {
      if (dto.presentations) {
        await tx.catalogBarcode.deleteMany({ where: { productId: id, presentationId: { not: null } } });
        await tx.productUnitConversion.deleteMany({
          where: { productId: id, companyId: user.companyId },
        });
      }
      const updated = await tx.product.update({
        where: { id },
        data: {
          ...normalized,
          ...(dto.active !== undefined ? { active: dto.active } : {}),
          ...(dto.presentations
            ? {
                unitConversions: {
                  create: dto.presentations.map((item) =>
                    this.presentationData(user.companyId, item),
                  ),
                },
              }
            : {}),
        },
        include: {
          unitConversions: true,
          category: true,
          supplier: true,
          unitOfMeasure: true,
        },
      });
      await this.replaceBarcodes(tx, user.companyId, updated);
      return updated;
    });
    await this.record(user, "products.update", "Product", id);
    return product;
  }

  async addPresentation(
    user: CurrentUser,
    productId: string,
    dto: CreatePresentationDto,
  ) {
    await this.findProduct(user.companyId, productId);
    const barcode = normalizeDigits(dto.barcode);
    if (barcode) {
      await this.ensureBarcodeCodesAvailable(user.companyId, [barcode]);
      const duplicate = await this.prisma.productUnitConversion.findFirst({
        where: { companyId: user.companyId, barcode },
      });
      if (duplicate)
        throw new ConflictException("Presentation barcode already exists");
    }
    const presentation = await this.prisma.$transaction(async (tx) => {
      const created = await tx.productUnitConversion.create({
        data: { productId, ...this.presentationData(user.companyId, dto) },
      });
      if (created.barcode) await tx.catalogBarcode.create({
        data: { companyId: user.companyId, code: created.barcode, productId, presentationId: created.id },
      });
      return created;
    });
    await this.record(
      user,
      "products.presentation.create",
      "ProductUnitConversion",
      presentation.id,
    );
    return presentation;
  }

  async resolveBarcode(companyId: string, rawCode: string) {
    const code = normalizeDigits(rawCode);
    if (!code) throw new BadRequestException("CÃ³digo de barras invÃ¡lido");
    const barcode = await this.prisma.catalogBarcode.findUnique({
      where: { companyId_code: { companyId, code } },
      include: { product: { include: { unitOfMeasure: true } }, presentation: true },
    });
    if (!barcode || !barcode.product.active || (barcode.presentation && !barcode.presentation.active)) {
      throw new NotFoundException("CÃ³digo de barras nÃ£o encontrado");
    }
    return barcode;
  }

  private async replaceBarcodes(
    tx: Prisma.TransactionClient,
    companyId: string,
    product: { id: string; barcode: string | null; unitConversions: Array<{ id: string; barcode: string | null }> },
  ) {
    await tx.catalogBarcode.deleteMany({ where: { companyId, productId: product.id } });
    const codes = [
      ...(product.barcode ? [{ companyId, code: product.barcode, productId: product.id }] : []),
      ...product.unitConversions.flatMap((item) => item.barcode ? [{ companyId, code: item.barcode, productId: product.id, presentationId: item.id }] : []),
    ];
    if (codes.length) await tx.catalogBarcode.createMany({ data: codes });
  }

  private productData(
    dto: CreateProductDto | UpdateProductDto,
    fallbackType?: ProductType,
  ) {
    const type = dto.type ?? fallbackType ?? ProductType.PRODUCT;
    const costPrice = dto.costPrice;
    const salePrice = dto.salePrice;
    const margin =
      salePrice !== undefined && salePrice > 0
        ? ((salePrice - (costPrice ?? 0)) / salePrice) * 100
        : undefined;
    return {
      ...(dto.name !== undefined
        ? { name: normalizeText(dto.name) as string }
        : {}),
      type,
      ...(dto.categoryId !== undefined
        ? { categoryId: dto.categoryId || null }
        : {}),
      ...(dto.supplierId !== undefined
        ? { supplierId: dto.supplierId || null }
        : {}),
      ...(dto.unitId !== undefined ? { unitId: dto.unitId || null } : {}),
      ...(dto.internalCode !== undefined
        ? { internalCode: normalizeCode(dto.internalCode) ?? null }
        : {}),
      ...(dto.barcode !== undefined
        ? { barcode: normalizeDigits(dto.barcode) ?? null }
        : {}),
      ...(costPrice !== undefined ? { costPrice } : {}),
      ...(salePrice !== undefined ? { salePrice } : {}),
      ...(margin !== undefined ? { estimatedMargin: margin } : {}),
      ...(dto.minimumStock !== undefined
        ? { minimumStock: type === ProductType.SERVICE ? 0 : dto.minimumStock }
        : {}),
      ...(dto.trackBatch !== undefined
        ? { trackBatch: type === ProductType.SERVICE ? false : dto.trackBatch }
        : {}),
      ...(type === ProductType.SERVICE
        ? { stockQuantity: 0, minimumStock: 0, trackBatch: false }
        : {}),
    };
  }

  private presentationData(companyId: string, dto: CreatePresentationDto) {
    return {
      companyId,
      name: normalizeText(dto.name) as string,
      barcode: normalizeDigits(dto.barcode),
      factorToBase: dto.factorToBase,
      salePrice: dto.salePrice,
    };
  }

  private async validateReferences(
    companyId: string,
    dto: CreateProductDto | UpdateProductDto,
  ) {
    const checks = [
      dto.categoryId
        ? this.prisma.productCategory.findFirst({
            where: { id: dto.categoryId, companyId, active: true },
          })
        : Promise.resolve(true),
      dto.supplierId
        ? this.prisma.supplier.findFirst({
            where: { id: dto.supplierId, companyId, active: true },
          })
        : Promise.resolve(true),
      dto.unitId
        ? this.prisma.unitOfMeasure.findFirst({
            where: { id: dto.unitId, companyId, active: true },
          })
        : Promise.resolve(true),
    ];
    const [category, supplier, unit] = await Promise.all(checks);
    if (!category) throw new BadRequestException("Category is not available");
    if (!supplier) throw new BadRequestException("Supplier is not available");
    if (!unit) throw new BadRequestException("Unit is not available");
  }

  private async ensureCodesAvailable(
    companyId: string,
    internalCode?: string | null,
    barcode?: string | null,
    id?: string,
  ) {
    if (!internalCode && !barcode) return;
    const duplicate = await this.prisma.product.findFirst({
      where: {
        companyId,
        ...(id ? { id: { not: id } } : {}),
        OR: [
          ...(internalCode ? [{ internalCode }] : []),
          ...(barcode ? [{ barcode }] : []),
        ],
      },
    });
    if (duplicate)
      throw new ConflictException("Product code or barcode already exists");
  }

  private async ensureBarcodeCodesAvailable(
    companyId: string,
    values: Array<string | null | undefined>,
    ignoredProductId?: string,
  ) {
    const codes = values.filter((value): value is string => Boolean(value));
    if (new Set(codes).size !== codes.length) {
      throw new ConflictException("CÃ³digo de barras repetido no produto");
    }
    if (!codes.length) return;
    const duplicate = await this.prisma.catalogBarcode.findFirst({
      where: {
        companyId,
        code: { in: codes },
        ...(ignoredProductId ? { productId: { not: ignoredProductId } } : {}),
      },
    });
    if (duplicate) throw new ConflictException("CÃ³digo de barras jÃ¡ utilizado");
  }

  private async requireCategory(companyId: string, id: string) {
    const category = await this.prisma.productCategory.findFirst({
      where: { id, companyId },
    });
    if (!category) throw new NotFoundException("Category not found");
    return category;
  }

  private record(
    user: CurrentUser,
    action: string,
    entity: string,
    entityId: string,
  ) {
    return this.auditService.record({
      companyId: user.companyId,
      userId: user.id,
      action,
      entity,
      entityId,
    });
  }
}
