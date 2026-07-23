INSERT INTO "Permission" ("id", "code", "description", "createdAt")
VALUES
  (concat('perm-', 'clinic-read'), 'clinic:read', 'clinic:read', CURRENT_TIMESTAMP),
  (concat('perm-', 'clinic-manage'), 'clinic:manage', 'clinic:manage', CURRENT_TIMESTAMP),
  (concat('perm-', 'payouts-read'), 'payouts:read', 'payouts:read', CURRENT_TIMESTAMP),
  (concat('perm-', 'payouts-manage'), 'payouts:manage', 'payouts:manage', CURRENT_TIMESTAMP)
ON CONFLICT ("code") DO NOTHING;

INSERT INTO "RolePermission" ("roleId", "permissionId")
SELECT r."id", p."id"
FROM "Role" r
JOIN "Permission" p ON p."code" IN ('clinic:read', 'clinic:manage', 'payouts:read', 'payouts:manage')
WHERE r."systemKey" = 'ADMINISTRADOR'
ON CONFLICT ("roleId", "permissionId") DO NOTHING;
