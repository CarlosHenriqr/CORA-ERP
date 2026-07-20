import { PermissionCode } from "@cora/shared";

export type CurrentUser = {
  id: string;
  companyId: string;
  roleId: string;
  permissions: PermissionCode[];
};
