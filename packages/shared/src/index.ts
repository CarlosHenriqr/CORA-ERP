export const permissionCodes = [
  "company:read",
  "company:update",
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
