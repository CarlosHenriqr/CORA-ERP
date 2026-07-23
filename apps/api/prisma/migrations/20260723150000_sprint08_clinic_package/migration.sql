CREATE TYPE "ClinicAppointmentStatus" AS ENUM ('SCHEDULED', 'CONFIRMED', 'CHECKED_IN', 'COMPLETED', 'NO_SHOW', 'CANCELED');
CREATE TYPE "ClinicPayoutRuleType" AS ENUM ('PERCENTAGE', 'FIXED_AMOUNT');
CREATE TYPE "ClinicPayoutStatus" AS ENUM ('NOT_APPLICABLE', 'PENDING_CONFIGURATION', 'CALCULATED', 'PAID', 'ADJUSTED');

CREATE TABLE "ClinicProfessional" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "userId" TEXT,
  "name" TEXT NOT NULL,
  "document" TEXT,
  "council" TEXT,
  "specialty" TEXT,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClinicProfessional_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClinicInsurance" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "isDefault" BOOLEAN NOT NULL DEFAULT false,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClinicInsurance_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClinicRoom" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClinicRoom_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClinicPayoutRule" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "professionalId" TEXT NOT NULL,
  "insuranceId" TEXT,
  "type" "ClinicPayoutRuleType" NOT NULL,
  "value" DECIMAL(12,2) NOT NULL,
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClinicPayoutRule_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "ClinicAppointment" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "patientId" TEXT NOT NULL,
  "professionalId" TEXT NOT NULL,
  "roomId" TEXT,
  "insuranceId" TEXT NOT NULL,
  "serviceId" TEXT NOT NULL,
  "scheduledStart" TIMESTAMP(3) NOT NULL,
  "scheduledEnd" TIMESTAMP(3) NOT NULL,
  "status" "ClinicAppointmentStatus" NOT NULL DEFAULT 'SCHEDULED',
  "price" DECIMAL(12,2) NOT NULL,
  "payoutAmount" DECIMAL(12,2),
  "payoutStatus" "ClinicPayoutStatus" NOT NULL DEFAULT 'NOT_APPLICABLE',
  "payoutRuleId" TEXT,
  "cancelReason" TEXT,
  "completedAt" TIMESTAMP(3),
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "ClinicAppointment_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "ClinicProfessional_userId_key" ON "ClinicProfessional"("userId");
CREATE INDEX "ClinicProfessional_companyId_name_idx" ON "ClinicProfessional"("companyId", "name");
CREATE INDEX "ClinicProfessional_companyId_active_idx" ON "ClinicProfessional"("companyId", "active");

CREATE UNIQUE INDEX "ClinicInsurance_companyId_name_key" ON "ClinicInsurance"("companyId", "name");
CREATE UNIQUE INDEX "ClinicInsurance_one_default_per_company_idx" ON "ClinicInsurance"("companyId") WHERE "isDefault" = true AND "active" = true;
CREATE INDEX "ClinicInsurance_companyId_active_idx" ON "ClinicInsurance"("companyId", "active");

CREATE UNIQUE INDEX "ClinicRoom_companyId_name_key" ON "ClinicRoom"("companyId", "name");
CREATE INDEX "ClinicRoom_companyId_active_idx" ON "ClinicRoom"("companyId", "active");

CREATE UNIQUE INDEX "ClinicPayoutRule_professional_insurance_active_idx" ON "ClinicPayoutRule"("companyId", "professionalId", "insuranceId") WHERE "insuranceId" IS NOT NULL AND "active" = true;
CREATE UNIQUE INDEX "ClinicPayoutRule_professional_default_active_idx" ON "ClinicPayoutRule"("companyId", "professionalId") WHERE "insuranceId" IS NULL AND "active" = true;
CREATE INDEX "ClinicPayoutRule_companyId_professionalId_active_idx" ON "ClinicPayoutRule"("companyId", "professionalId", "active");
CREATE INDEX "ClinicPayoutRule_companyId_insuranceId_idx" ON "ClinicPayoutRule"("companyId", "insuranceId");

CREATE INDEX "ClinicAppointment_companyId_scheduledStart_idx" ON "ClinicAppointment"("companyId", "scheduledStart");
CREATE INDEX "ClinicAppointment_companyId_status_scheduledStart_idx" ON "ClinicAppointment"("companyId", "status", "scheduledStart");
CREATE INDEX "ClinicAppointment_companyId_professionalId_scheduledStart_idx" ON "ClinicAppointment"("companyId", "professionalId", "scheduledStart");
CREATE INDEX "ClinicAppointment_companyId_roomId_scheduledStart_idx" ON "ClinicAppointment"("companyId", "roomId", "scheduledStart");
CREATE INDEX "ClinicAppointment_companyId_payoutStatus_idx" ON "ClinicAppointment"("companyId", "payoutStatus");

ALTER TABLE "ClinicProfessional" ADD CONSTRAINT "ClinicProfessional_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicProfessional" ADD CONSTRAINT "ClinicProfessional_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ClinicInsurance" ADD CONSTRAINT "ClinicInsurance_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ClinicRoom" ADD CONSTRAINT "ClinicRoom_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "ClinicPayoutRule" ADD CONSTRAINT "ClinicPayoutRule_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicPayoutRule" ADD CONSTRAINT "ClinicPayoutRule_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "ClinicProfessional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicPayoutRule" ADD CONSTRAINT "ClinicPayoutRule_insuranceId_fkey" FOREIGN KEY ("insuranceId") REFERENCES "ClinicInsurance"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "ClinicAppointment" ADD CONSTRAINT "ClinicAppointment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicAppointment" ADD CONSTRAINT "ClinicAppointment_patientId_fkey" FOREIGN KEY ("patientId") REFERENCES "Customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicAppointment" ADD CONSTRAINT "ClinicAppointment_professionalId_fkey" FOREIGN KEY ("professionalId") REFERENCES "ClinicProfessional"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicAppointment" ADD CONSTRAINT "ClinicAppointment_roomId_fkey" FOREIGN KEY ("roomId") REFERENCES "ClinicRoom"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "ClinicAppointment" ADD CONSTRAINT "ClinicAppointment_insuranceId_fkey" FOREIGN KEY ("insuranceId") REFERENCES "ClinicInsurance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicAppointment" ADD CONSTRAINT "ClinicAppointment_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "ClinicAppointment" ADD CONSTRAINT "ClinicAppointment_payoutRuleId_fkey" FOREIGN KEY ("payoutRuleId") REFERENCES "ClinicPayoutRule"("id") ON DELETE SET NULL ON UPDATE CASCADE;

INSERT INTO "ClinicInsurance" ("id", "companyId", "name", "isDefault", "active", "updatedAt")
SELECT CONCAT('clinic-insurance-default-', "id"), "id", 'Particular', true, true, CURRENT_TIMESTAMP
FROM "Company"
ON CONFLICT ("companyId", "name") DO NOTHING;
