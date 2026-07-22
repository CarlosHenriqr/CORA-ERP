import { PrismaClient, ProductType } from "@prisma/client";
import { CurrentUser } from "./auth/current-user";
import { InventoryService } from "./inventory/inventory.service";

const describeWithDatabase = process.env.DATABASE_URL
  ? describe
  : describe.skip;

describeWithDatabase("Sprint 04 real PostgreSQL acceptance", () => {
  const prisma = new PrismaClient();
  const inventory = new InventoryService(prisma as never);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const companyIds: string[] = [];
  const userIds: string[] = [];
  const roleIds: string[] = [];
  let userA: CurrentUser;
  let userB: CurrentUser;
  let productAId: string;

  beforeAll(async () => {
    const [companyA, companyB] = await Promise.all([
      prisma.company.create({ data: { legalName: `Sprint04 A ${suffix}` } }),
      prisma.company.create({ data: { legalName: `Sprint04 B ${suffix}` } }),
    ]);
    companyIds.push(companyA.id, companyB.id);
    const [accountA, accountB, roleA, roleB] = await Promise.all([
      prisma.user.create({
        data: { name: "Estoquista A", email: `stock-a-${suffix}@cora.local` },
      }),
      prisma.user.create({
        data: { name: "Estoquista B", email: `stock-b-${suffix}@cora.local` },
      }),
      prisma.role.create({
        data: { companyId: companyA.id, name: `Stock A ${suffix}` },
      }),
      prisma.role.create({
        data: { companyId: companyB.id, name: `Stock B ${suffix}` },
      }),
    ]);
    userIds.push(accountA.id, accountB.id);
    roleIds.push(roleA.id, roleB.id);
    await prisma.employeeProfile.createMany({
      data: [
        { companyId: companyA.id, userId: accountA.id, roleId: roleA.id },
        { companyId: companyB.id, userId: accountB.id, roleId: roleB.id },
      ],
    });
    userA = {
      id: accountA.id,
      companyId: companyA.id,
      roleId: roleA.id,
      permissions: ["stock:read", "stock:adjust", "stock:receive"],
    };
    userB = {
      id: accountB.id,
      companyId: companyB.id,
      roleId: roleB.id,
      permissions: ["stock:read", "stock:adjust", "stock:receive"],
    };
    const product = await prisma.product.create({
      data: {
        companyId: companyA.id,
        name: `Produto estoque ${suffix}`,
        type: ProductType.PRODUCT,
        minimumStock: 2,
      },
    });
    productAId = product.id;
  });

  afterAll(async () => {
    await prisma.inventoryMovement.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.inventoryCountItem.deleteMany({
      where: { inventoryCount: { companyId: { in: companyIds } } },
    });
    await prisma.inventoryCount.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.product.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.auditLog.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.employeeProfile.deleteMany({
      where: { companyId: { in: companyIds } },
    });
    await prisma.role.deleteMany({ where: { id: { in: roleIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
    await prisma.$disconnect();
  });

  it("updates balance, movement and audit atomically", async () => {
    const movement = await inventory.createInbound(userA, {
      productId: productAId,
      type: "PURCHASE",
      quantity: 5,
      reason: "Recebimento inicial",
    });
    expect(movement.quantity.toString()).toBe("5");
    expect(movement.balanceBefore.toString()).toBe("0");
    expect(movement.balanceAfter.toString()).toBe("5");
    expect(
      (
        await prisma.product.findUniqueOrThrow({ where: { id: productAId } })
      ).stockQuantity.toString(),
    ).toBe("5");
    expect(
      await prisma.auditLog.count({
        where: { entityId: movement.id, companyId: userA.companyId },
      }),
    ).toBe(1);
  });

  it("blocks another company and leaves the original balance unchanged", async () => {
    await expect(
      inventory.createOutbound(userB, {
        productId: productAId,
        type: "MANUAL_OUT",
        quantity: 1,
        reason: "Tentativa indevida",
      }),
    ).rejects.toThrow("Produto de estoque não encontrado");
    expect(
      (
        await prisma.product.findUniqueOrThrow({ where: { id: productAId } })
      ).stockQuantity.toString(),
    ).toBe("5");
  });

  it("rolls back an outbound movement when stock is insufficient", async () => {
    const before = await prisma.inventoryMovement.count({
      where: { productId: productAId },
    });
    await expect(
      inventory.createOutbound(userA, {
        productId: productAId,
        type: "LOSS",
        quantity: 6,
        reason: "Perda impossível",
      }),
    ).rejects.toThrow("Saldo insuficiente ou produto indisponível");
    expect(
      await prisma.inventoryMovement.count({
        where: { productId: productAId },
      }),
    ).toBe(before);
  });

  it("creates an inventory count and reconciles its adjustment", async () => {
    const count = await inventory.createCount(userA, {
      notes: "Contagem mensal",
      items: [{ productId: productAId, countedQuantity: 3 }],
    });
    expect(count.items[0]?.difference.toString()).toBe("-2");
    const reconciliation = await inventory.reconcile(userA.companyId);
    expect(reconciliation.reconciled).toBe(true);
    expect(
      (
        await prisma.product.findUniqueOrThrow({ where: { id: productAId } })
      ).stockQuantity.toString(),
    ).toBe("3");
  });

  it("allows only one concurrent withdrawal of the last available unit", async () => {
    await inventory.adjust(userA, {
      productId: productAId,
      countedQuantity: 1,
      reason: "Preparar concorrência",
    });
    const results = await Promise.allSettled([
      inventory.createOutbound(userA, {
        productId: productAId,
        type: "MANUAL_OUT",
        quantity: 1,
        reason: "Concorrente A",
      }),
      inventory.createOutbound(userA, {
        productId: productAId,
        type: "MANUAL_OUT",
        quantity: 1,
        reason: "Concorrente B",
      }),
    ]);
    expect(
      results.filter((result) => result.status === "fulfilled"),
    ).toHaveLength(1);
    expect(
      results.filter((result) => result.status === "rejected"),
    ).toHaveLength(1);
    expect(
      (
        await prisma.product.findUniqueOrThrow({ where: { id: productAId } })
      ).stockQuantity.toString(),
    ).toBe("0");
  });
});
