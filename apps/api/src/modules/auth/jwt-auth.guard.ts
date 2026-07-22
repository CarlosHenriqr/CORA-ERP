import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { CurrentUser } from "./current-user";

type JwtPayload = Omit<CurrentUser, "id"> & { sub?: string };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private readonly jwtService: JwtService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<{
      headers: { authorization?: string };
      user?: CurrentUser;
    }>();
    const token = request.headers.authorization?.replace(/^Bearer\s+/i, "");

    if (!token) {
      throw new UnauthorizedException("Missing bearer token");
    }

    try {
      const payload = await this.jwtService.verifyAsync<JwtPayload>(token);
      if (
        !payload.sub ||
        !payload.companyId ||
        !payload.roleId ||
        !Array.isArray(payload.permissions)
      ) {
        throw new UnauthorizedException("Invalid bearer token payload");
      }
      request.user = {
        id: payload.sub,
        companyId: payload.companyId,
        roleId: payload.roleId,
        permissions: payload.permissions,
      };
      return true;
    } catch {
      throw new UnauthorizedException("Invalid bearer token");
    }
  }
}
