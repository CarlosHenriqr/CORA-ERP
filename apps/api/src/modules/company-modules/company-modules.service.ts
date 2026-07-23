import { BadRequestException, Injectable } from "@nestjs/common";
import {
  mandatoryModuleCodes,
  ModuleConfig,
  moduleCodes,
  moduleDependencies,
  modulePresetCatalog,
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
    const configured = await this.prisma.companyModule.findMany({
      where: { companyId },
      select: { code: true, enabled: true, config: true },
    });
    const enabledModules = this.activeCodesFrom(configured);
    const configs = this.configsFrom(configured);
    const usageByModule = await this.getUsageByModule(companyId);

    return {
      enabledModules,
      catalog: moduleCatalog.map((module) => ({
        ...module,
        enabled: enabledModules.includes(module.code),
        config: configs[module.code] ?? {},
        usageCount: usageByModule[module.code] ?? 0,
        disableWarning:
          enabledModules.includes(module.code) && (usageByModule[module.code] ?? 0) > 0
            ? `Existem ${usageByModule[module.code]} registros deste modulo. Ao desativar, os dados serao preservados, mas menus e acoes ficam bloqueados.`
            : null,
      })),
      presets: modulePresetCatalog,
      moduleConfigs: configs,
      usageByModule,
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

  async update(
    user: CurrentUser,
    requestedModules: ModuleCode[],
    requestedConfigs: Record<string, ModuleConfig> = {},
    disableConfirmations: ModuleCode[] = [],
  ) {
    const enabledModules = this.validate(requestedModules);
    const enabledSet = new Set(enabledModules);
    const sanitizedConfigs = this.sanitizeConfigs(enabledModules, requestedConfigs);
    await this.assertDisableConfirmed(user.companyId, enabledSet, disableConfirmations);

    await this.prisma.$transaction(
      moduleCodes.map((code) =>
        this.prisma.companyModule.upsert({
          where: { companyId_code: { companyId: user.companyId, code } },
          update: {
            enabled: enabledSet.has(code),
            config: sanitizedConfigs[code] ?? {},
          },
          create: {
            companyId: user.companyId,
            code,
            enabled: enabledSet.has(code),
            config: sanitizedConfigs[code] ?? {},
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
      metadata: { enabledModules, moduleConfigs: sanitizedConfigs },
    });

    return this.getConfiguration(user.companyId);
  }

  applyPreset(user: CurrentUser, preset: ModulePresetCode) {
    const definition = modulePresetCatalog.find((item) => item.code === preset);
    return this.update(
      user,
      [...modulePresets[preset]],
      definition?.config ?? {},
      [...moduleCodes],
    );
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

  private activeCodesFrom(items: Array<{ code: string; enabled: boolean }>) {
    const active = new Set<ModuleCode>(mandatoryModuleCodes);
    for (const item of items) {
      if (item.enabled && moduleCodes.includes(item.code as ModuleCode)) active.add(item.code as ModuleCode);
    }
    return moduleCodes.filter((code) => active.has(code));
  }

  private configsFrom(items: Array<{ code: string; config: unknown }>) {
    const result: Partial<Record<ModuleCode, ModuleConfig>> = {};
    for (const item of items) {
      if (!moduleCodes.includes(item.code as ModuleCode)) continue;
      if (item.config && typeof item.config === "object" && !Array.isArray(item.config)) {
        result[item.code as ModuleCode] = item.config as ModuleConfig;
      }
    }
    return result;
  }

  private sanitizeConfigs(enabledModules: ModuleCode[], requestedConfigs: Record<string, ModuleConfig>) {
    const enabled = new Set(enabledModules);
    const allowedOptions = new Map(moduleCatalog.map((module) => [module.code, new Set((module.options ?? []).map((option) => option.key))]));
    const sanitized: Partial<Record<ModuleCode, ModuleConfig>> = {};
    for (const code of enabledModules) {
      const input = requestedConfigs[code];
      if (!input || typeof input !== "object" || Array.isArray(input)) continue;
      const allowed = allowedOptions.get(code) ?? new Set<string>();
      const config: ModuleConfig = {};
      for (const [key, value] of Object.entries(input)) {
        if (!allowed.has(key)) continue;
        if (code === "CLINIC" && key === "clinicalRecords") {
          config[key] = false;
          continue;
        }
        if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") config[key] = value;
      }
      if (Object.keys(config).length) sanitized[code] = config;
    }
    return Object.fromEntries(Object.entries(sanitized).filter(([code]) => enabled.has(code as ModuleCode))) as Partial<Record<ModuleCode, ModuleConfig>>;
  }

  private async assertDisableConfirmed(
    companyId: string,
    nextEnabled: Set<ModuleCode>,
    confirmations: ModuleCode[],
  ) {
    const current = await this.getActiveCodes(companyId);
    const currentEnabled = new Set(current);
    const confirmed = new Set(confirmations);
    const usage = await this.getUsageByModule(companyId);
    const blocked = moduleCodes.filter(
      (code) =>
        currentEnabled.has(code) &&
        !mandatoryModuleCodes.includes(code) &&
        !nextEnabled.has(code) &&
        (usage[code] ?? 0) > 0 &&
        !confirmed.has(code),
    );

    if (blocked.length) {
      throw new BadRequestException(
        `Confirme a desativacao dos modulos com dados: ${blocked.join(", ")}`,
      );
    }
  }

  private async getUsageByModule(companyId: string) {
    const [
      customers,
      leads,
      suppliers,
      products,
      inventoryMovements,
      inventoryCounts,
      sales,
      accountsPayable,
      accountsReceivable,
      cashRegisters,
      clinicProfessionals,
      clinicInsurances,
      clinicRooms,
      clinicAppointments,
    ] = await Promise.all([
      this.prisma.customer.count({ where: { companyId } }),
      this.prisma.lead.count({ where: { companyId } }),
      this.prisma.supplier.count({ where: { companyId } }),
      this.prisma.product.count({ where: { companyId } }),
      this.prisma.inventoryMovement.count({ where: { companyId } }),
      this.prisma.inventoryCount.count({ where: { companyId } }),
      this.prisma.sale.count({ where: { companyId } }),
      this.prisma.accountPayable.count({ where: { companyId } }),
      this.prisma.accountReceivable.count({ where: { companyId } }),
      this.prisma.cashRegister.count({ where: { companyId } }),
      this.prisma.clinicProfessional.count({ where: { companyId } }),
      this.prisma.clinicInsurance.count({ where: { companyId } }),
      this.prisma.clinicRoom.count({ where: { companyId } }),
      this.prisma.clinicAppointment.count({ where: { companyId } }),
    ]);

    return {
      CORE: 0,
      CUSTOMERS: customers,
      CRM: leads,
      SUPPLIERS: suppliers,
      CATALOG: products,
      INVENTORY: inventoryMovements + inventoryCounts,
      SALES: sales,
      FINANCE: accountsPayable + accountsReceivable + cashRegisters,
      REPORTS: 0,
      ADEGA: 0,
      CLINIC: clinicProfessionals + clinicInsurances + clinicRooms + clinicAppointments,
    } satisfies Record<ModuleCode, number>;
  }
}
