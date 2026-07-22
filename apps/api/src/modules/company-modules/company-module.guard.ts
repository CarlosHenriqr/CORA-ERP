import { CanActivate, ExecutionContext, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { mandatoryModuleCodes, ModuleCode } from "@cora/shared";
import { CompanyModulesService } from "./company-modules.service";
import { REQUIRED_MODULE_KEY } from "./required-module.decorator";

@Injectable()
export class CompanyModuleGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly companyModulesService: CompanyModulesService
  ) {}

  async canActivate(context: ExecutionContext) {
    const required = this.reflector.getAllAndOverride<ModuleCode>(
      REQUIRED_MODULE_KEY,
      [context.getHandler(), context.getClass()]
    );

    if (!required || mandatoryModuleCodes.includes(required)) {
      return true;
    }

    const request = context.switchToHttp().getRequest<{
      user?: { companyId?: string };
    }>();
    const companyId = request.user?.companyId;

    if (!companyId) {
      return false;
    }

    const activeModules = await this.companyModulesService.getActiveCodes(companyId);
    return activeModules.includes(required);
  }
}
