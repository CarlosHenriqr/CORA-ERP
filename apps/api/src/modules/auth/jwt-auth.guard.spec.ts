import { ExecutionContext, UnauthorizedException } from "@nestjs/common";
import { JwtAuthGuard } from "./jwt-auth.guard";

describe("JwtAuthGuard", () => {
  const request: { headers: { authorization?: string }; user?: unknown } = {
    headers: { authorization: "Bearer token" },
  };
  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as ExecutionContext;
  const jwt = { verifyAsync: jest.fn() };
  const guard = new JwtAuthGuard(jwt as never);

  beforeEach(() => {
    jest.clearAllMocks();
    delete request.user;
    request.headers.authorization = "Bearer token";
  });

  it("maps the signed JWT subject to the internal user id", async () => {
    jwt.verifyAsync.mockResolvedValue({
      sub: "user-1",
      companyId: "company-1",
      roleId: "role-1",
      permissions: ["stock:read"],
    });
    await expect(guard.canActivate(context)).resolves.toBe(true);
    expect(request.user).toEqual({
      id: "user-1",
      companyId: "company-1",
      roleId: "role-1",
      permissions: ["stock:read"],
    });
  });

  it("rejects a valid signature with an incomplete security payload", async () => {
    jwt.verifyAsync.mockResolvedValue({
      companyId: "company-1",
      permissions: [],
    });
    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
    expect(request.user).toBeUndefined();
  });
});
