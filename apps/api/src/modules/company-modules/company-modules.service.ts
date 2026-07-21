import { BadRequestException, Injectable } from "@nestjs/common";
import {
  mandatoryModuleCodes,
  moduleCodes,
  moduleDependencies,
  modulePresets,
  ModuleCode,
  ModulePresetCode,
} from "@cora/shared";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../auth/current-user";
import { PrismaService } from "../prisma/prisma.service";
import { moduleCatalog } from "./module-catalog";

@Injectable()
export class CompanyModulesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditService: AuditService,
  ) {}

  async getConfiguration(companyId: string) {
    const enabledModules = await this.getActiveCodes(companyId);

    return {
      enabledModules,
      catalog: moduleCatalog.map((module) => ({
        ...module,
        enabled: enabledModules.includes(module.code),
      })),
      presets: Object.entries(modulePresets).map(([code, modules]) => ({
        code,
        modules,
      })),
    };
  }

  async getActiveCodes(companyId: string): Promise<ModuleCode[]> {
    const configured = await this.prisma.companyModule.findMany({
      where: { companyId, enabled: true },
      select: { code: true },
    });
    const active = new Set<ModuleCode>(mandatoryModuleCodes);

    for (const item of configured) {
      if (moduleCodes.includes(item.code as ModuleCode)) {
        active.add(item.code as ModuleCode);
      }
    }

    return moduleCodes.filter((code) => active.has(code));
  }

  async update(user: CurrentUser, requestedModules: ModuleCode[]) {
    const enabledModules = this.validate(requestedModules);
    const enabledSet = new Set(enabledModules);

    await this.prisma.$transaction(
      moduleCodes.map((code) =>
        this.prisma.companyModule.upsert({
          where: { companyId_code: { companyId: user.companyId, code } },
          update: { enabled: enabledSet.has(code) },
          create: {
            companyId: user.companyId,
            code,
            enabled: enabledSet.has(code),
          },
        }),
      ),
    );

    await this.auditService.record({
      companyId: user.companyId,
      userId: user.id,
      action: "company.modules.update",
      entity: "Company",
      entityId: user.companyId,
      metadata: { enabledModules },
    });

    return this.getConfiguration(user.companyId);
  }

  applyPreset(user: CurrentUser, preset: ModulePresetCode) {
    return this.update(user, [...modulePresets[preset]]);
  }

  validate(requestedModules: ModuleCode[]) {
    const enabled = new Set<ModuleCode>([
      ...mandatoryModuleCodes,
      ...requestedModules,
    ]);

    for (const code of enabled) {
      for (const dependency of moduleDependencies[code] ?? []) {
        if (!enabled.has(dependency)) {
          throw new BadRequestException(
            `Module ${code} requires module ${dependency}`,
          );
        }
      }
    }

    return moduleCodes.filter((code) => enabled.has(code));
  }
}
