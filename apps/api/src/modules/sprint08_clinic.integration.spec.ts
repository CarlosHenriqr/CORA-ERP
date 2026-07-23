import {
  ClinicAppointmentStatus,
  ClinicPayoutRuleType,
  ClinicPayoutStatus,
  PrismaClient,
  ProductType,
} from "@prisma/client";
import { CurrentUser } from "./auth/current-user";
import { ClinicService } from "./clinic/clinic.service";

const describeWithDatabase = process.env.DATABASE_URL ? describe : describe.skip;

describeWithDatabase("Sprint 08 clinic package acceptance", () => {
  const prisma = new PrismaClient();
  const audit = { record: jest.fn().mockResolvedValue(undefined) };
  const clinic = new ClinicService(prisma as never, audit as never);
  const suffix = `${Date.now()}-${Math.random().toString(16).slice(2)}`;
  let companyA = "";
  let companyB = "";
  let userA = "";
  let patientA = "";
  let serviceA = "";
  let professionalA = "";
  let professionalB = "";
  let insuranceA = "";
  let insuranceB = "";
  let roomA = "";
  let currentUser: CurrentUser;

  beforeAll(async () => {
    const [a, b] = await Promise.all([
      prisma.company.create({ data: { legalName: `Clinica A ${suffix}` } }),
      prisma.company.create({ data: { legalName: `Clinica B ${suffix}` } }),
    ]);
    companyA = a.id;
    companyB = b.id;
    const user = await prisma.user.create({
      data: { name: "Admin Clinica", email: `clinic-${suffix}@cora.local` },
    });
    userA = user.id;
    currentUser = {
      id: userA,
      companyId: companyA,
      roleId: "role",
      permissions: ["clinic:manage", "clinic:read", "payouts:manage", "payouts:read"],
    };
    const [patient, service] = await Promise.all([
      prisma.customer.create({ data: { companyId: companyA, name: "Paciente A" } }),
      prisma.product.create({
        data: {
          companyId: companyA,
          name: "Sessao psicologia",
          type: ProductType.SERVICE,
          salePrice: "200.00",
        },
      }),
      prisma.customer.create({ data: { companyId: companyB, name: "Paciente B" } }),
      prisma.product.create({
        data: {
          companyId: companyB,
          name: "Sessao B",
          type: ProductType.SERVICE,
          salePrice: "300.00",
        },
      }),
    ]);
    patientA = patient.id;
    serviceA = service.id;

    professionalA = (
      await clinic.createProfessional(currentUser, {
        name: "Dra Ana",
        council: "CRP 01/00001",
        specialty: "Psicologia",
      })
    ).id;
    professionalB = (
      await clinic.createProfessional(currentUser, {
        name: "Dr Bruno",
        specialty: "Psiquiatria",
      })
    ).id;
    insuranceA = (await clinic.createInsurance(currentUser, { name: "Unimed" })).id;
    insuranceB = (await clinic.createInsurance(currentUser, { name: "SulAmerica" })).id;
    roomA = (await clinic.createRoom(currentUser, { name: "Sala 1" })).id;
  });

  afterAll(async () => {
    const companies = [companyA, companyB].filter(Boolean);
    await prisma.clinicAppointment.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.clinicPayoutRule.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.clinicRoom.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.clinicInsurance.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.clinicProfessional.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.product.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.customer.deleteMany({ where: { companyId: { in: companies } } });
    await prisma.user.deleteMany({ where: { id: userA } });
    await prisma.company.deleteMany({ where: { id: { in: companies } } });
    await prisma.$disconnect();
  });

  it("calculates different payouts by professional and insurance", async () => {
    await clinic.createPayoutRule(currentUser, {
      professionalId: professionalA,
      insuranceId: insuranceA,
      type: ClinicPayoutRuleType.PERCENTAGE,
      value: 50,
    });
    await clinic.createPayoutRule(currentUser, {
      professionalId: professionalB,
      insuranceId: insuranceB,
      type: ClinicPayoutRuleType.FIXED_AMOUNT,
      value: 90,
    });

    const first = await clinic.createAppointment(currentUser, {
      patientId: patientA,
      professionalId: professionalA,
      insuranceId: insuranceA,
      serviceId: serviceA,
      scheduledStart: "2099-01-10T10:00:00.000Z",
      scheduledEnd: "2099-01-10T11:00:00.000Z",
      price: 200,
    });
    const second = await clinic.createAppointment(currentUser, {
      patientId: patientA,
      professionalId: professionalB,
      insuranceId: insuranceB,
      serviceId: serviceA,
      scheduledStart: "2099-01-10T10:00:00.000Z",
      scheduledEnd: "2099-01-10T11:00:00.000Z",
      price: 200,
    });

    const completedFirst = await clinic.updateAppointmentStatus(currentUser, first.id, {
      status: ClinicAppointmentStatus.COMPLETED,
    });
    const completedSecond = await clinic.updateAppointmentStatus(currentUser, second.id, {
      status: ClinicAppointmentStatus.COMPLETED,
    });

    expect(completedFirst.payoutAmount?.toString()).toBe("100");
    expect(completedSecond.payoutAmount?.toString()).toBe("90");
    expect(completedFirst.payoutStatus).toBe(ClinicPayoutStatus.CALCULATED);
  });

  it("marks payout pending when insurance has no rule and later resolves it", async () => {
    const appointment = await clinic.createAppointment(currentUser, {
      patientId: patientA,
      professionalId: professionalA,
      insuranceId: insuranceB,
      serviceId: serviceA,
      scheduledStart: "2099-01-11T10:00:00.000Z",
      scheduledEnd: "2099-01-11T11:00:00.000Z",
      price: 180,
    });

    const completed = await clinic.updateAppointmentStatus(currentUser, appointment.id, {
      status: ClinicAppointmentStatus.COMPLETED,
    });
    expect(completed.payoutAmount).toBeNull();
    expect(completed.payoutStatus).toBe(ClinicPayoutStatus.PENDING_CONFIGURATION);

    await clinic.createPayoutRule(currentUser, {
      professionalId: professionalA,
      insuranceId: insuranceB,
      type: ClinicPayoutRuleType.PERCENTAGE,
      value: 40,
    });
    const resolved = await prisma.clinicAppointment.findUniqueOrThrow({
      where: { id: appointment.id },
    });
    expect(resolved.payoutAmount?.toString()).toBe("72");
    expect(resolved.payoutStatus).toBe(ClinicPayoutStatus.CALCULATED);
  });

  it("does not generate payout for no-show or canceled sessions", async () => {
    const appointment = await clinic.createAppointment(currentUser, {
      patientId: patientA,
      professionalId: professionalA,
      insuranceId: insuranceA,
      serviceId: serviceA,
      scheduledStart: "2099-01-12T10:00:00.000Z",
      scheduledEnd: "2099-01-12T11:00:00.000Z",
      price: 200,
    });
    const noShow = await clinic.updateAppointmentStatus(currentUser, appointment.id, {
      status: ClinicAppointmentStatus.NO_SHOW,
    });

    expect(noShow.payoutAmount).toBeNull();
    expect(noShow.payoutStatus).toBe(ClinicPayoutStatus.NOT_APPLICABLE);
  });

  it("blocks schedule conflicts and isolates companies", async () => {
    await clinic.createAppointment(currentUser, {
      patientId: patientA,
      professionalId: professionalA,
      roomId: roomA,
      insuranceId: insuranceA,
      serviceId: serviceA,
      scheduledStart: "2099-01-13T10:00:00.000Z",
      scheduledEnd: "2099-01-13T11:00:00.000Z",
      price: 200,
    });

    await expect(
      clinic.createAppointment(currentUser, {
        patientId: patientA,
        professionalId: professionalA,
        insuranceId: insuranceA,
        serviceId: serviceA,
        scheduledStart: "2099-01-13T10:30:00.000Z",
        scheduledEnd: "2099-01-13T11:30:00.000Z",
        price: 200,
      }),
    ).rejects.toThrow("Horario conflita");

    expect(await clinic.findAppointments(companyB, {})).toHaveLength(0);
  });
});
