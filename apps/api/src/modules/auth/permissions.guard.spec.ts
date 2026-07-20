import { ExecutionContext } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { PermissionsGuard } from "./permissions.guard";
import { REQUIRED_PERMISSIONS_KEY } from "./permissions.decorator";

function contextWithPermissions(permissions: string[]): ExecutionContext {
  return {
    getHandler: jest.fn(),
    getClass: jest.fn(),
    switchToHttp: () => ({
      getRequest: () => ({ user: { permissions } })
    })
  } as unknown as ExecutionContext;
}

describe("PermissionsGuard", () => {
  it("allows user with required permission", () => {
    const reflector = {
      getAllAndOverride: jest.fn((key) =>
        key === REQUIRED_PERMISSIONS_KEY ? ["sales:create"] : []
      )
    } as unknown as Reflector;

    const guard = new PermissionsGuard(reflector);

    expect(guard.canActivate(contextWithPermissions(["sales:create"]))).toBe(true);
  });

  it("denies user without required permission", () => {
    const reflector = {
      getAllAndOverride: jest.fn((key) =>
        key === REQUIRED_PERMISSIONS_KEY ? ["finance:read"] : []
      )
    } as unknown as Reflector;

    const guard = new PermissionsGuard(reflector);

    expect(guard.canActivate(contextWithPermissions(["sales:create"]))).toBe(false);
  });
});
