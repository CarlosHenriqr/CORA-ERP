import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";

@Injectable()
export class CompanyContextGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{
      user?: { companyId?: string };
      companyId?: string;
    }>();

    if (request.user?.companyId) {
      request.companyId = request.user.companyId;
    }

    return true;
  }
}
