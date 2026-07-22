import { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { CompanyModuleGuard } from "./company-module.guard";

describe("CompanyModuleGuard", () => {
  const reflector = {
    getAllAndOverride: jest.fn()
  };
  const companyModulesService = {
    getActiveCodes: jest.fn()
  };
  const context = {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user: { companyId: "company-a" } })
    })
  } as unknown as ExecutionContext;
  let guard: CompanyModuleGuard;

  beforeEach(() => {
    jest.clearAllMocks();
    guard = new CompanyModuleGuard(
      reflector as unknown as Reflector,
      companyModulesService as never
    );
  });

  it("allows routes without module metadata", async () => {
    reflector.getAllAndOverride.mockReturnValue(undefined);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });

  it("rejects a disabled module", async () => {
    reflector.getAllAndOverride.mockReturnValue("INVENTORY");
    companyModulesService.getActiveCodes.mockResolvedValue(["CORE", "CATALOG"]);
    await expect(guard.canActivate(context)).resolves.toBe(false);
  });

  it("allows an active module", async () => {
    reflector.getAllAndOverride.mockReturnValue("INVENTORY");
    companyModulesService.getActiveCodes.mockResolvedValue([
      "CORE",
      "CATALOG",
      "INVENTORY"
    ]);
    await expect(guard.canActivate(context)).resolves.toBe(true);
  });
});
