export const permissionCodes = [
  "company:read",
  "company:update",
  "modules:read",
  "modules:update",
  "leads:read",
  "leads:create",
  "leads:update",
  "leads:assign",
  "leads:convert",
  "leads:export",
  "users:invite",
  "users:read",
  "users:update",
  "customers:read",
  "customers:create",
  "customers:update",
  "suppliers:read",
  "suppliers:create",
  "suppliers:update",
  "products:read",
  "products:create",
  "products:update",
  "stock:read",
  "stock:adjust",
  "stock:receive",
  "sales:read",
  "sales:create",
  "sales:discount",
  "sales:cancel",
  "finance:read",
  "finance:create",
  "finance:update",
  "reports:read",
  "clinic:read",
  "clinic:manage",
  "payouts:read",
  "payouts:manage",
] as const;

export type PermissionCode = (typeof permissionCodes)[number];

export const moduleCodes = [
  "CORE",
  "CUSTOMERS",
  "CRM",
  "SUPPLIERS",
  "CATALOG",
  "INVENTORY",
  "SALES",
  "FINANCE",
  "REPORTS",
  "ADEGA",
  "CLINIC",
] as const;

export type ModuleCode = (typeof moduleCodes)[number];

export const mandatoryModuleCodes: ModuleCode[] = ["CORE"];

export const moduleDependencies: Partial<Record<ModuleCode, ModuleCode[]>> = {
  CRM: ["CUSTOMERS"],
  INVENTORY: ["CATALOG"],
  SALES: ["CATALOG"],
  FINANCE: ["SALES"],
  REPORTS: ["SALES"],
  ADEGA: ["CUSTOMERS", "CATALOG", "INVENTORY", "SALES", "FINANCE"],
  CLINIC: ["CUSTOMERS", "CATALOG", "SALES", "FINANCE"],
};

export type ModuleConfigValue = string | number | boolean;
export type ModuleConfig = Record<string, ModuleConfigValue>;

export const modulePresetDefinitions = {
  COMERCIO: [
    {
      code: "COMERCIO",
      name: "Comercio geral",
      description: "Loja, mercado pequeno, distribuicao simples ou operacao de balcao.",
      modules: ["CORE", "CUSTOMERS", "CRM", "SUPPLIERS", "CATALOG", "INVENTORY", "SALES", "FINANCE", "REPORTS"],
      config: {
        SALES: { allowCreditSale: true, requireCashRegister: false, receiptMode: "NON_FISCAL" },
        INVENTORY: { blockNegativeStock: true, lowStockAlerts: true },
        FINANCE: { cashRegisterMode: "OPTIONAL" },
        CRM: { pipelineMode: "COMPLETE" },
      },
    },
  ],
  ADEGA: [
    {
      code: "ADEGA",
      name: "Adega",
      description: "PDV com estoque, apresentacoes, fiado, entregas e relatorios.",
      modules: ["CORE", "CUSTOMERS", "CRM", "SUPPLIERS", "CATALOG", "INVENTORY", "SALES", "FINANCE", "REPORTS", "ADEGA"],
      config: {
        SALES: { allowCreditSale: true, requireCashRegister: true, receiptMode: "NON_FISCAL" },
        INVENTORY: { blockNegativeStock: true, lowStockAlerts: true, bottleReturn: true, coldStock: true },
        FINANCE: { cashRegisterMode: "REQUIRED" },
        CRM: { pipelineMode: "SIMPLE" },
        ADEGA: { deliveryMode: "BASIC", ageVerification: true },
      },
    },
  ],
  SERVICOS: [
    {
      code: "SERVICOS",
      name: "Servicos",
      description: "Agenda comercial leve, clientes, servicos vendidos e financeiro.",
      modules: ["CORE", "CUSTOMERS", "CRM", "CATALOG", "SALES", "FINANCE", "REPORTS"],
      config: {
        SALES: { allowCreditSale: true, requireCashRegister: false, receiptMode: "NON_FISCAL" },
        FINANCE: { cashRegisterMode: "OPTIONAL" },
        CRM: { pipelineMode: "COMPLETE" },
      },
    },
  ],
  CLINICA_ADMINISTRATIVA: [
    {
      code: "CLINICA_ADMINISTRATIVA",
      name: "Clinica administrativa",
      description: "Pacientes/clientes, servicos, financeiro, relatorios e base para agenda.",
      modules: ["CORE", "CUSTOMERS", "CRM", "CATALOG", "SALES", "FINANCE", "REPORTS", "CLINIC"],
      config: {
        SALES: { allowCreditSale: true, requireCashRegister: false, receiptMode: "NON_FISCAL" },
        FINANCE: { cashRegisterMode: "OPTIONAL" },
        CRM: { pipelineMode: "SIMPLE", clinicalDataAllowed: false },
        CLINIC: { scheduling: false, professionals: true, insurance: true, payoutRules: false, clinicalRecords: false },
      },
    },
  ],
  CLINICA_AGENDA: [
    {
      code: "CLINICA_AGENDA",
      name: "Clinica com agenda",
      description: "Base administrativa de clinica com agenda, profissionais, convenios e repasse futuro.",
      modules: ["CORE", "CUSTOMERS", "CRM", "CATALOG", "SALES", "FINANCE", "REPORTS", "CLINIC"],
      config: {
        SALES: { allowCreditSale: true, requireCashRegister: false, receiptMode: "NON_FISCAL" },
        FINANCE: { cashRegisterMode: "OPTIONAL" },
        CRM: { pipelineMode: "SIMPLE", clinicalDataAllowed: false },
        CLINIC: { scheduling: true, professionals: true, insurance: true, payoutRules: true, clinicalRecords: false },
      },
    },
  ],
} as const;

export type ModulePresetCode = keyof typeof modulePresetDefinitions;

export const modulePresetCatalog = Object.values(modulePresetDefinitions).map(
  ([preset]) => preset,
) as Array<{
  code: ModulePresetCode;
  name: string;
  description: string;
  modules: readonly ModuleCode[];
  config: Partial<Record<ModuleCode, ModuleConfig>>;
}>;

export const modulePresets = Object.fromEntries(
  modulePresetCatalog.map((preset) => [preset.code, preset.modules]),
) as Record<ModulePresetCode, readonly ModuleCode[]>;
