import { SuppliersService } from "./suppliers.service";

describe("SuppliersService", () => {
  const prisma = {
    supplier: { findFirst: jest.fn(), create: jest.fn() },
    $transaction: jest.fn(),
  };
  const audit = { record: jest.fn() };
  const user = { id: "u1", companyId: "c1", roleId: "r1", permissions: [] };
  let service: SuppliersService;
  beforeEach(() => {
    jest.clearAllMocks();
    service = new SuppliersService(prisma as never, audit as never);
  });

  it("normalizes supplier and nested contacts", async () => {
    prisma.supplier.findFirst.mockResolvedValue(null);
    prisma.supplier.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: "s1", ...data }),
    );
    await service.create(user, {
      name: "  Distribuidora X ",
      document: "04.252.011/0001-10",
      contacts: [
        { name: " Maria ", email: " MARIA@X.COM ", phone: "(11) 3333-2222" },
      ],
    });
    expect(prisma.supplier.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({
          companyId: "c1",
          name: "Distribuidora X",
          document: "04252011000110",
          contacts: {
            create: [
              expect.objectContaining({
                name: "Maria",
                email: "maria@x.com",
                phone: "1133332222",
              }),
            ],
          },
        }),
      }),
    );
  });
});
