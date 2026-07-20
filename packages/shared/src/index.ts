export const permissionCodes = [
  "company:read",
  "company:update",
  "modules:read",
  "modules:update",
  "users:invite",
  "users:read",
  "users:update",
  "customers:read",
  "customers:create",
  "customers:update",
  "products:read",
  "products:create",
  "products:update",
  "stock:read",
  "stock:adjust",
  "stock:receive",
  "sales:read",
  "sales:create",
  "sales:cancel",
  "finance:read",
  "finance:create",
  "finance:update",
  "reports:read"
] as const;

export type PermissionCode = (typeof permissionCodes)[number];

export const moduleCodes = [
  "CORE",
  "CUSTOMERS",
  "SUPPLIERS",
  "CATALOG",
  "INVENTORY",
  "SALES",
  "FINANCE",
  "REPORTS",
  "ADEGA"
] as const;

export type ModuleCode = (typeof moduleCodes)[number];

export const mandatoryModuleCodes: ModuleCode[] = ["CORE"];

export const moduleDependencies: Partial<Record<ModuleCode, ModuleCode[]>> = {
  INVENTORY: ["CATALOG"],
  SALES: ["CATALOG"],
  FINANCE: ["SALES"],
  REPORTS: ["SALES"],
  ADEGA: ["CUSTOMERS", "CATALOG", "INVENTORY", "SALES", "FINANCE"]
};

export const modulePresets = {
  COMERCIO: [
    "CORE",
    "CUSTOMERS",
    "SUPPLIERS",
    "CATALOG",
    "INVENTORY",
    "SALES",
    "FINANCE",
    "REPORTS"
  ],
  ADEGA: [
    "CORE",
    "CUSTOMERS",
    "SUPPLIERS",
    "CATALOG",
    "INVENTORY",
    "SALES",
    "FINANCE",
    "REPORTS",
    "ADEGA"
  ],
  SERVICOS: ["CORE", "CUSTOMERS", "CATALOG", "SALES", "FINANCE", "REPORTS"]
} as const satisfies Record<string, readonly ModuleCode[]>;

export type ModulePresetCode = keyof typeof modulePresets;
