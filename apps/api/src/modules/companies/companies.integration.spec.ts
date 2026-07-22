import { PrismaClient } from "@prisma/client";
import { AuditService } from "../audit/audit.service";
import { CurrentUser } from "../auth/current-user";
import { CompaniesService } from "./companies.service";

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDatabase("CompaniesService multi-company isolation", () => {
  const prisma = new PrismaClient();
  const auditService = new AuditService(prisma as never);
  const service = new CompaniesService(prisma as never, auditService);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  const emailA = `tenant-a-${suffix}@cora.local`;
  const emailB = `tenant-b-${suffix}@cora.local`;
  const companyIds: string[] = [];
  const userIds: string[] = [];
  const roleIds: string[] = [];

  afterAll(async () => {
    await prisma.auditLog.deleteMany({ where: { companyId: { in: companyIds } } });
    await prisma.employeeProfile.deleteMany({
      where: { OR: [{ companyId: { in: companyIds } }, { userId: { in: userIds } }] }
    });
    await prisma.role.deleteMany({ where: { id: { in: roleIds } } });
    await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    await prisma.company.deleteMany({ where: { id: { in: companyIds } } });
    await prisma.$disconnect();
  });

  it("updates only the company derived from the authenticated user", async () => {
    const [companyA, companyB] = await Promise.all([
      prisma.company.create({
        data: { legalName: `Tenant A ${suffix}`, tradeName: "Tenant A" }
      }),
      prisma.company.create({
        data: { legalName: `Tenant B ${suffix}`, tradeName: "Tenant B" }
      })
    ]);
    companyIds.push(companyA.id, companyB.id);

    const [userA, userB] = await Promise.all([
      prisma.user.create({ data: { email: emailA, name: "Tenant A User" } }),
      prisma.user.create({ data: { email: emailB, name: "Tenant B User" } })
    ]);
    userIds.push(userA.id, userB.id);

    const [roleA, roleB] = await Promise.all([
      prisma.role.create({
        data: { companyId: companyA.id, name: `Admin A ${suffix}` }
      }),
      prisma.role.create({
        data: { companyId: companyB.id, name: `Admin B ${suffix}` }
      })
    ]);
    roleIds.push(roleA.id, roleB.id);

    await Promise.all([
      prisma.employeeProfile.create({
        data: { companyId: companyA.id, userId: userA.id, roleId: roleA.id }
      }),
      prisma.employeeProfile.create({
        data: { companyId: companyB.id, userId: userB.id, roleId: roleB.id }
      })
    ]);

    const currentUser: CurrentUser = {
      id: userA.id,
      companyId: companyA.id,
      roleId: roleA.id,
      permissions: ["company:update"]
    };

    await service.update(currentUser, {
      tradeName: "Tenant A Updated",
      document: "11111111111111"
    });

    const [updatedA, untouchedB] = await Promise.all([
      prisma.company.findUniqueOrThrow({ where: { id: companyA.id } }),
      prisma.company.findUniqueOrThrow({ where: { id: companyB.id } })
    ]);

    expect(updatedA.tradeName).toBe("Tenant A Updated");
    expect(updatedA.document).toBe("11111111111111");
    expect(untouchedB.tradeName).toBe("Tenant B");
    expect(untouchedB.document).toBeNull();
  });
});
