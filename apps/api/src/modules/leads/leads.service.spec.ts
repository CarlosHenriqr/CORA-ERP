import { BadRequestException, ConflictException } from "@nestjs/common";
import { LeadActivityType, LeadStage } from "@prisma/client";
import { LeadsService } from "./leads.service";

describe("LeadsService", () => {
  const prisma = {
    lead: {
      findFirst: jest.fn(),
      update: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
    },
    leadActivity: {
      count: jest.fn(),
      create: jest.fn(),
      findFirst: jest.fn(),
      update: jest.fn(),
    },
    customer: { findFirst: jest.fn() },
    employeeProfile: { findUnique: jest.fn(), findMany: jest.fn() },
    $transaction: jest.fn(),
  };
  const audit = { record: jest.fn() };
  const user = { id: "u1", companyId: "c1", roleId: "r1", permissions: [] };
  let service: LeadsService;
  beforeEach(() => {
    jest.clearAllMocks();
    service = new LeadsService(prisma as never, audit as never);
  });

  it("requires a reason when a lead is lost", async () => {
    prisma.lead.findFirst.mockResolvedValue({ id: "l1" });
    await expect(
      service.changeStage(user, "l1", {
        stage: LeadStage.LOST,
        lostReason: "  ",
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it("filters overdue tasks for the responsible person", async () => {
    prisma.$transaction.mockResolvedValue([[], 0]);
    await service.findAll("c1", {
      page: 1,
      pageSize: 20,
      overdue: true,
      assignedToUserId: "u1",
    });
    const query = prisma.$transaction.mock.calls[0][0];
    expect(query).toHaveLength(2);
    expect(prisma.lead.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          companyId: "c1",
          assignedToUserId: "u1",
          activities: {
            some: expect.objectContaining({
              type: LeadActivityType.TASK,
              completedAt: null,
            }),
          },
        }),
      }),
    );
  });

  it("blocks duplicate conversion and keeps the original lead", async () => {
    prisma.lead.findFirst.mockResolvedValue({
      id: "l1",
      convertedCustomerId: "customer",
      activities: [],
    });
    await expect(service.convert(user, "l1", {})).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(prisma.lead.update).not.toHaveBeenCalled();
  });

  it("lists only active responsibles from the current company", async () => {
    prisma.employeeProfile.findMany.mockResolvedValue([
      { user: { id: "u1", name: "Ana", email: "ana@cora.local" } },
    ]);
    await expect(service.listResponsibles("c1")).resolves.toEqual([
      { id: "u1", name: "Ana", email: "ana@cora.local" },
    ]);
    expect(prisma.employeeProfile.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { companyId: "c1", status: "ACTIVE" } }),
    );
  });
});
