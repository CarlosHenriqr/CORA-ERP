import { PrismaClient } from "@prisma/client";
import * as bcrypt from "bcrypt";
import { modulePresets, permissionCodes } from "@cora/shared";

const prisma = new PrismaClient();

const rolePermissions: Record<string, string[]> = {
  Administrador: [...permissionCodes],
  Gerente: permissionCodes.filter(
    (code) => !["company:update", "users:update"].includes(code),
  ),
  Vendedor: [
    "customers:read",
    "customers:create",
    "leads:read",
    "leads:create",
    "leads:update",
    "leads:convert",
    "products:read",
    "stock:read",
    "sales:read",
    "sales:create",
  ],
  Estoquista: ["products:read", "stock:read", "stock:adjust", "stock:receive"],
};

async function main() {
  for (const code of permissionCodes) {
    await prisma.permission.upsert({
      where: { code },
      update: {},
      create: { code, description: code },
    });
  }

  for (const [name, codes] of Object.entries(rolePermissions)) {
    const role = await prisma.role.upsert({
      where: { systemKey: name.toUpperCase() },
      update: { name },
      create: { name, systemKey: name.toUpperCase() },
    });

    const permissions = await prisma.permission.findMany({
      where: { code: { in: codes } },
    });

    await prisma.rolePermission.deleteMany({ where: { roleId: role.id } });
    await prisma.rolePermission.createMany({
      data: permissions.map((permission) => ({
        roleId: role.id,
        permissionId: permission.id,
      })),
      skipDuplicates: true,
    });
  }

  const company = await prisma.company.upsert({
    where: { id: "seed-company" },
    update: {},
    create: {
      id: "seed-company",
      legalName: "Cora Gestao Demo LTDA",
      tradeName: "Cora Demo",
      document: "00000000000100",
      email: "demo@coragestao.local",
    },
  });

  const adminRole = await prisma.role.findUniqueOrThrow({
    where: { systemKey: "ADMINISTRADOR" },
  });

  const adminPasswordHash = await bcrypt.hash("Cora@12345", 10);
  const user = await prisma.user.upsert({
    where: { email: "admin@coragestao.local" },
    update: {
      name: "Administrador",
      passwordHash: adminPasswordHash,
      status: "ACTIVE",
    },
    create: {
      name: "Administrador",
      email: "admin@coragestao.local",
      passwordHash: adminPasswordHash,
    },
  });

  await prisma.employeeProfile.upsert({
    where: {
      companyId_userId: {
        companyId: company.id,
        userId: user.id,
      },
    },
    update: { roleId: adminRole.id },
    create: {
      companyId: company.id,
      userId: user.id,
      roleId: adminRole.id,
    },
  });

  for (const code of modulePresets.COMERCIO) {
    await prisma.companyModule.upsert({
      where: { companyId_code: { companyId: company.id, code } },
      update: { enabled: true },
      create: { companyId: company.id, code, enabled: true },
    });
  }

  for (const unit of [
    { code: "UN", name: "Unidade", decimals: 0 },
    { code: "KG", name: "Quilograma", decimals: 3 },
    { code: "L", name: "Litro", decimals: 3 },
    { code: "H", name: "Hora", decimals: 2 },
  ]) {
    await prisma.unitOfMeasure.upsert({
      where: { companyId_code: { companyId: company.id, code: unit.code } },
      update: { name: unit.name, decimals: unit.decimals, active: true },
      create: { companyId: company.id, ...unit },
    });
  }
}

main()
  .finally(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
