import { CustomersService } from "./customers.service";

describe("CustomersService", () => {
  const prisma = {
    customer: { findFirst: jest.fn(), create: jest.fn() },
    $transaction: jest.fn(),
  };
  const audit = { record: jest.fn() };
  const user = { id: "u1", companyId: "c1", roleId: "r1", permissions: [] };
  let service: CustomersService;
  beforeEach(() => {
    jest.clearAllMocks();
    service = new CustomersService(prisma as never, audit as never);
  });

  it("normalizes contacts and scopes creation to the company", async () => {
    prisma.customer.findFirst.mockResolvedValue(null);
    prisma.customer.create.mockImplementation(({ data }) =>
      Promise.resolve({ id: "customer", ...data }),
    );
    await service.create(user, {
      name: "  Ana ",
      email: " ANA@EXAMPLE.COM ",
      phone: "(11) 99999-0000",
      document: "529.982.247-25",
      creditLimit: 0,
    });
    expect(prisma.customer.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        companyId: "c1",
        name: "Ana",
        email: "ana@example.com",
        phone: "11999990000",
        document: "52998224725",
      }),
    });
  });

  it("does not return a customer from another company", async () => {
    prisma.customer.findFirst.mockResolvedValue(null);
    await expect(service.findOne("c1", "customer-c2")).rejects.toThrow(
      "Customer not found",
    );
    expect(prisma.customer.findFirst).toHaveBeenCalledWith({
      where: { id: "customer-c2", companyId: "c1" },
    });
  });
});
