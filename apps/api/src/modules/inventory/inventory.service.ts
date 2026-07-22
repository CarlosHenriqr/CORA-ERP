import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from "@nestjs/common";
import { InventoryMovementType, Prisma, ProductType } from "@prisma/client";
import { CurrentUser } from "../auth/current-user";
import { PrismaService } from "../prisma/prisma.service";
import { AdjustStockDto } from "./dto/adjust-stock.dto";
import { CreateInboundMovementDto } from "./dto/create-inbound-movement.dto";
import { CreateInventoryCountDto } from "./dto/create-inventory-count.dto";
import { CreateOutboundMovementDto } from "./dto/create-outbound-movement.dto";
import { InventoryQueryDto } from "./dto/inventory-query.dto";

type TransactionClient = Prisma.TransactionClient;

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async listProducts(companyId: string, query: InventoryQueryDto) {
    const where: Prisma.ProductWhereInput = {
      companyId,
      type: ProductType.PRODUCT,
      ...(query.search
        ? { name: { contains: query.search.trim(), mode: "insensitive" } }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.product.findMany({
        where,
        select: {
          id: true,
          name: true,
          internalCode: true,
          stockQuantity: true,
          minimumStock: true,
          active: true,
          unitOfMeasure: { select: { code: true, decimals: true } },
        },
        orderBy: { name: "asc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.product.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async listMovements(companyId: string, query: InventoryQueryDto) {
    const where: Prisma.InventoryMovementWhereInput = {
      companyId,
      ...(query.productId ? { productId: query.productId } : {}),
      ...(query.type ? { type: query.type } : {}),
      ...(query.search
        ? {
            product: {
              name: { contains: query.search.trim(), mode: "insensitive" },
            },
          }
        : {}),
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.inventoryMovement.findMany({
        where,
        include: {
          product: { select: { name: true, internalCode: true } },
          user: { select: { name: true } },
        },
        orderBy: [{ createdAt: "desc" }, { id: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.inventoryMovement.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  async lowStockAlerts(companyId: string) {
    const products = await this.prisma.product.findMany({
      where: {
        companyId,
        type: ProductType.PRODUCT,
        active: true,
        minimumStock: { gt: 0 },
      },
      select: {
        id: true,
        name: true,
        internalCode: true,
        stockQuantity: true,
        minimumStock: true,
      },
      orderBy: { name: "asc" },
    });
    return products.filter((product) =>
      product.stockQuantity.lessThanOrEqualTo(product.minimumStock),
    );
  }

  async reconcile(companyId: string) {
    const [products, totals] = await Promise.all([
      this.prisma.product.findMany({
        where: { companyId, type: ProductType.PRODUCT },
        select: { id: true, name: true, stockQuantity: true },
        orderBy: { name: "asc" },
      }),
      this.prisma.inventoryMovement.groupBy({
        by: ["productId"],
        where: { companyId },
        _sum: { quantity: true },
      }),
    ]);
    const projected = new Map(
      totals.map((item) => [
        item.productId,
        item._sum.quantity ?? new Prisma.Decimal(0),
      ]),
    );
    const items = products.map((product) => {
      const movementBalance =
        projected.get(product.id) ?? new Prisma.Decimal(0);
      return {
        productId: product.id,
        name: product.name,
        projectedBalance: product.stockQuantity,
        movementBalance,
        difference: product.stockQuantity.minus(movementBalance),
        reconciled: product.stockQuantity.equals(movementBalance),
      };
    });
    return {
      reconciled: items.every((item) => item.reconciled),
      mismatches: items.filter((item) => !item.reconciled),
      checked: items.length,
    };
  }

  async listCounts(companyId: string, query: InventoryQueryDto) {
    const where: Prisma.InventoryCountWhereInput = {
      companyId,
      ...(query.from || query.to
        ? {
            createdAt: {
              ...(query.from ? { gte: new Date(query.from) } : {}),
              ...(query.to ? { lte: new Date(query.to) } : {}),
            },
          }
        : {}),
    };
    const [items, total] = await this.prisma.$transaction([
      this.prisma.inventoryCount.findMany({
        where,
        include: {
          user: { select: { name: true } },
          items: {
            include: { product: { select: { name: true } } },
            orderBy: { product: { name: "asc" } },
          },
        },
        orderBy: { createdAt: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.inventoryCount.count({ where }),
    ]);
    return { items, total, page: query.page, pageSize: query.pageSize };
  }

  createInbound(user: CurrentUser, dto: CreateInboundMovementDto) {
    return this.withSerializableTransaction((tx) =>
      this.applyDelta(
        tx,
        user,
        dto.productId,
        new Prisma.Decimal(dto.quantity),
        dto.type as InventoryMovementType,
        dto.reason,
        "MANUAL",
      ),
    );
  }

  createOutbound(user: CurrentUser, dto: CreateOutboundMovementDto) {
    return this.withSerializableTransaction((tx) =>
      this.applyDelta(
        tx,
        user,
        dto.productId,
        new Prisma.Decimal(dto.quantity).negated(),
        dto.type as InventoryMovementType,
        dto.reason,
        "MANUAL",
      ),
    );
  }

  adjust(user: CurrentUser, dto: AdjustStockDto) {
    return this.withSerializableTransaction(async (tx) => {
      const product = await this.requireProduct(
        tx,
        user.companyId,
        dto.productId,
      );
      const target = new Prisma.Decimal(dto.countedQuantity);
      const delta = target.minus(product.stockQuantity);
      if (delta.isZero()) {
        throw new BadRequestException("O saldo informado já é o saldo atual");
      }
      return this.applyDelta(
        tx,
        user,
        dto.productId,
        delta,
        InventoryMovementType.ADJUSTMENT,
        dto.reason,
        "MANUAL_ADJUSTMENT",
      );
    });
  }

  async createCount(user: CurrentUser, dto: CreateInventoryCountDto) {
    const uniqueIds = new Set(dto.items.map((item) => item.productId));
    if (uniqueIds.size !== dto.items.length) {
      throw new BadRequestException("A contagem não pode repetir produtos");
    }
    return this.withSerializableTransaction(async (tx) => {
      const count = await tx.inventoryCount.create({
        data: {
          companyId: user.companyId,
          userId: user.id,
          notes: dto.notes?.trim() || null,
        },
      });
      const ordered = [...dto.items].sort((a, b) =>
        a.productId.localeCompare(b.productId),
      );
      for (const item of ordered) {
        const product = await this.requireProduct(
          tx,
          user.companyId,
          item.productId,
        );
        const counted = new Prisma.Decimal(item.countedQuantity);
        const difference = counted.minus(product.stockQuantity);
        await tx.inventoryCountItem.create({
          data: {
            inventoryCountId: count.id,
            productId: product.id,
            expectedQuantity: product.stockQuantity,
            countedQuantity: counted,
            difference,
          },
        });
        if (!difference.isZero()) {
          await this.applyDelta(
            tx,
            user,
            product.id,
            difference,
            InventoryMovementType.ADJUSTMENT,
            dto.notes?.trim() || "Contagem de inventário",
            "INVENTORY_COUNT",
            count.id,
            count.id,
          );
        }
      }
      await tx.auditLog.create({
        data: {
          companyId: user.companyId,
          userId: user.id,
          action: "inventory.count.create",
          entity: "InventoryCount",
          entityId: count.id,
          metadata: { items: dto.items.length },
        },
      });
      return tx.inventoryCount.findUniqueOrThrow({
        where: { id: count.id },
        include: { items: { include: { product: true } } },
      });
    });
  }

  private async applyDelta(
    tx: TransactionClient,
    user: CurrentUser,
    productId: string,
    delta: Prisma.Decimal,
    type: InventoryMovementType,
    reason: string,
    origin: string,
    originId?: string,
    inventoryCountId?: string,
  ) {
    await this.requireProduct(tx, user.companyId, productId);
    if (delta.isZero())
      throw new BadRequestException("A quantidade deve alterar o saldo");

    const result = delta.isNegative()
      ? await tx.product.updateMany({
          where: {
            id: productId,
            companyId: user.companyId,
            type: ProductType.PRODUCT,
            active: true,
            stockQuantity: { gte: delta.abs() },
          },
          data: { stockQuantity: { decrement: delta.abs() } },
        })
      : await tx.product.updateMany({
          where: {
            id: productId,
            companyId: user.companyId,
            type: ProductType.PRODUCT,
            active: true,
          },
          data: { stockQuantity: { increment: delta } },
        });

    if (result.count !== 1) {
      throw new ConflictException("Saldo insuficiente ou produto indisponível");
    }
    const updated = await tx.product.findUniqueOrThrow({
      where: { id: productId },
    });
    const movement = await tx.inventoryMovement.create({
      data: {
        companyId: user.companyId,
        productId,
        userId: user.id,
        inventoryCountId,
        quantity: delta,
        balanceBefore: updated.stockQuantity.minus(delta),
        balanceAfter: updated.stockQuantity,
        type,
        reason: reason.trim(),
        origin,
        originId,
      },
      include: { product: true },
    });
    await tx.auditLog.create({
      data: {
        companyId: user.companyId,
        userId: user.id,
        action: "inventory.movement.create",
        entity: "InventoryMovement",
        entityId: movement.id,
        metadata: { productId, type, origin },
      },
    });
    return movement;
  }

  private async requireProduct(
    tx: TransactionClient,
    companyId: string,
    productId: string,
  ) {
    const product = await tx.product.findFirst({
      where: {
        id: productId,
        companyId,
        type: ProductType.PRODUCT,
        active: true,
      },
    });
    if (!product)
      throw new NotFoundException("Produto de estoque não encontrado");
    return product;
  }

  private async withSerializableTransaction<T>(
    operation: (tx: TransactionClient) => Promise<T>,
  ): Promise<T> {
    for (let attempt = 1; attempt <= 3; attempt += 1) {
      try {
        return await this.prisma.$transaction(operation, {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        });
      } catch (error) {
        if (this.isWriteConflict(error) && attempt < 3) continue;
        if (this.isWriteConflict(error)) {
          throw new ConflictException("Conflito concorrente; tente novamente");
        }
        throw error;
      }
    }
    throw new ConflictException("Conflito concorrente; tente novamente");
  }

  private isWriteConflict(error: unknown) {
    return (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2034"
    );
  }
}
