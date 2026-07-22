import { BadRequestException, ConflictException } from "@nestjs/common";
import { ProductType } from "@prisma/client";
import { CatalogService } from "./catalog.service";

describe("CatalogService", () => {
  const prisma = {
    productCategory: { findFirst: jest.fn() },
    supplier: { findFirst: jest.fn() },
    unitOfMeasure: { findFirst: jest.fn() },
    product: { findFirst: jest.fn(), create: jest.fn() },
    catalogBarcode: { findFirst: jest.fn(), deleteMany: jest.fn(), createMany: jest.fn() },
    $transaction: jest.fn(),
  };
  const audit = { record: jest.fn() };
  const user = { id: "u1", companyId: "c1", roleId: "r1", permissions: [] };
  let service: CatalogService;
  beforeEach(() => {
    jest.clearAllMocks();
    service = new CatalogService(prisma as never, audit as never);
    prisma.$transaction.mockImplementation((operation) => operation(prisma));
    prisma.product.findFirst.mockResolvedValue(null);
    prisma.catalogBarcode.findFirst.mockResolvedValue(null);
  });

  it("requires a base unit for stock products", async () => {
    await expect(
      service.createProduct(user, {
        name: "Item",
        type: ProductType.PRODUCT,
        costPrice: 1,
        salePrice: 2,
        minimumStock: 0,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("creates services without stock or unit and calculates margin", async () => {
    prisma.product.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: "p1", ...data, barcode: null, unitConversions: [] }),
    );
    const result = await service.createProduct(user, {
      name: " Consulta ",
      type: ProductType.SERVICE,
      costPrice: 40,
      salePrice: 100,
      minimumStock: 99,
      trackBatch: true,
    });
    expect(result).toEqual(
      expect.objectContaining({
        name: "Consulta",
        minimumStock: 0,
        stockQuantity: 0,
        trackBatch: false,
        estimatedMargin: 60,
      }),
    );
  });

  it("rejects duplicate codes inside a company", async () => {
    prisma.product.findFirst.mockResolvedValue({ id: "existing" });
    await expect(
      service.createProduct(user, {
        name: "Consulta",
        type: ProductType.SERVICE,
        internalCode: " abc ",
        costPrice: 0,
        salePrice: 0,
        minimumStock: 0,
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("stores the presentation factor relative to the base unit", async () => {
    prisma.product.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: "p2", ...data, barcode: null, unitConversions: [] }),
    );
    await service.createProduct(user, {
      name: "Caixa",
      type: ProductType.SERVICE,
      costPrice: 0,
      salePrice: 120,
      minimumStock: 0,
      presentations: [
        { name: "Caixa com 12", factorToBase: 12, salePrice: 120 },
      ],
    });
    expect(prisma.product.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          unitConversions: {
            create: [expect.objectContaining({ factorToBase: 12 })],
          },
        }),
      }),
    );
  });
});
