import { BadRequestException } from "@nestjs/common";
import { CompanyModulesService } from "./company-modules.service";

describe("CompanyModulesService", () => {
  const prisma = {
    companyModule: {
      findMany: jest.fn(),
      upsert: jest.fn()
    },
    $transaction: jest.fn()
  };
  const auditService = { record: jest.fn() };
  const user = {
    id: "user-a",
    companyId: "company-a",
    roleId: "role-a",
    permissions: ["modules:update" as const]
  };
  let service: CompanyModulesService;

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.companyModule.findMany.mockResolvedValue([]);
    prisma.companyModule.upsert.mockResolvedValue({});
    prisma.$transaction.mockImplementation((queries: Promise<unknown>[]) =>
      Promise.all(queries)
    );
    auditService.record.mockResolvedValue(undefined);
    service = new CompanyModulesService(prisma as never, auditService as never);
  });

  it("keeps CORE active even when no optional module is requested", async () => {
    const result = await service.update(user, []);

    expect(result.enabledModules).toEqual(["CORE"]);
    expect(auditService.record).toHaveBeenCalledWith(
      expect.objectContaining({
        companyId: "company-a",
        action: "company.modules.update",
        metadata: { enabledModules: ["CORE"] }
      })
    );
  });

  it("rejects a module when its dependency is disabled", async () => {
    await expect(service.update(user, ["SALES"])).rejects.toBeInstanceOf(
      BadRequestException
    );
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("applies a valid preset", async () => {
    prisma.companyModule.findMany.mockResolvedValue(
      ["CORE", "CUSTOMERS", "CRM", "CATALOG", "SALES", "FINANCE", "REPORTS"].map(
        (code) => ({ code })
      )
    );
    const result = await service.applyPreset(user, "SERVICOS");

    expect(result.enabledModules).toEqual([
      "CORE",
      "CUSTOMERS",
      "CRM",
      "CATALOG",
      "SALES",
      "FINANCE",
      "REPORTS"
    ]);
  });
});
