import { InventoryMovementType, Prisma, ProductType } from "@prisma/client";
import { InventoryService } from "./inventory.service";

describe("InventoryService", () => {
  const user = {
    id: "user-1",
    companyId: "company-1",
    roleId: "role-1",
    permissions: ["stock:read", "stock:adjust", "stock:receive"] as const,
  };
  const product = {
    id: "product-1",
    companyId: "company-1",
    type: ProductType.PRODUCT,
    active: true,
    stockQuantity: new Prisma.Decimal(10),
  };
  const tx = {
    product: {
      findFirst: jest.fn(),
      updateMany: jest.fn(),
      findUniqueOrThrow: jest.fn(),
    },
    inventoryMovement: { create: jest.fn() },
    inventoryCount: { create: jest.fn(), findUniqueOrThrow: jest.fn() },
    inventoryCountItem: { create: jest.fn() },
    auditLog: { create: jest.fn() },
  };
  const prisma = {
    $transaction: jest.fn(),
    product: { findMany: jest.fn() },
    inventoryMovement: { groupBy: jest.fn() },
  };
  let service: InventoryService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((operation) => operation(tx));
    tx.product.findFirst.mockResolvedValue(product);
    tx.product.updateMany.mockResolvedValue({ count: 1 });
    tx.product.findUniqueOrThrow.mockResolvedValue({
      ...product,
      stockQuantity: new Prisma.Decimal(15),
    });
    tx.inventoryMovement.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: "movement-1", ...data }),
    );
    tx.auditLog.create.mockResolvedValue({});
    service = new InventoryService(prisma as never);
  });

  it("records inbound quantity as a positive immutable movement", async () => {
    await service.createInbound(user as never, {
      productId: product.id,
      type: "PURCHASE",
      quantity: 5,
      reason: "Nota de entrada 10",
    });
    expect(tx.product.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        data: { stockQuantity: { increment: new Prisma.Decimal(5) } },
      }),
    );
    expect(tx.inventoryMovement.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        companyId: "company-1",
        userId: "user-1",
        quantity: new Prisma.Decimal(5),
        balanceBefore: new Prisma.Decimal(10),
        balanceAfter: new Prisma.Decimal(15),
        type: InventoryMovementType.PURCHASE,
        origin: "MANUAL",
      }),
      include: { product: true },
    });
  });

  it("uses a conditional decrement and rejects insufficient stock", async () => {
    tx.product.updateMany.mockResolvedValue({ count: 0 });
    await expect(
      service.createOutbound(user as never, {
        productId: product.id,
        type: "LOSS",
        quantity: 11,
        reason: "Perda confirmada",
      }),
    ).rejects.toThrow("Saldo insuficiente ou produto indisponível");
    expect(tx.inventoryMovement.create).not.toHaveBeenCalled();
  });

  it("rejects a count containing the same product twice before opening a transaction", async () => {
    await expect(
      service.createCount(user as never, {
        items: [
          { productId: product.id, countedQuantity: 1 },
          { productId: product.id, countedQuantity: 2 },
        ],
      }),
    ).rejects.toThrow("A contagem não pode repetir produtos");
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("reports projection differences scoped to the requested company", async () => {
    prisma.product.findMany.mockResolvedValue([
      { id: product.id, name: "Produto", stockQuantity: new Prisma.Decimal(5) },
    ]);
    prisma.inventoryMovement.groupBy.mockResolvedValue([
      { productId: product.id, _sum: { quantity: new Prisma.Decimal(4) } },
    ]);
    const result = await service.reconcile("company-1");
    expect(result.reconciled).toBe(false);
    expect(result.mismatches[0]?.difference.toString()).toBe("1");
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { companyId: "company-1", type: ProductType.PRODUCT },
      }),
    );
  });
});
