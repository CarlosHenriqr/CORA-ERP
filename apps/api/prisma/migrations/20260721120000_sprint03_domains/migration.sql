CREATE TYPE "LeadStage" AS ENUM ('NEW', 'CONTACTED', 'QUALIFIED', 'PROPOSAL', 'WON', 'LOST');
CREATE TYPE "LeadActivityType" AS ENUM ('CALL', 'MESSAGE', 'EMAIL', 'MEETING', 'DEMO', 'PROPOSAL', 'NOTE', 'TASK', 'STAGE_CHANGE', 'CONVERSION', 'LOSS');

ALTER TABLE "Product" ADD COLUMN "unitId" TEXT;

CREATE TABLE "UnitOfMeasure" (
    "id" TEXT NOT NULL, "companyId" TEXT NOT NULL, "code" TEXT NOT NULL,
    "name" TEXT NOT NULL, "decimals" INTEGER NOT NULL DEFAULT 3,
    "active" BOOLEAN NOT NULL DEFAULT true, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "UnitOfMeasure_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SupplierContact" (
    "id" TEXT NOT NULL, "companyId" TEXT NOT NULL, "supplierId" TEXT NOT NULL,
    "name" TEXT NOT NULL, "role" TEXT, "phone" TEXT, "email" TEXT,
    "primary" BOOLEAN NOT NULL DEFAULT false, "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL, CONSTRAINT "SupplierContact_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "Lead" (
    "id" TEXT NOT NULL, "companyId" TEXT NOT NULL, "assignedToUserId" TEXT,
    "convertedCustomerId" TEXT, "name" TEXT NOT NULL, "companyName" TEXT,
    "document" TEXT, "phone" TEXT, "email" TEXT, "source" TEXT, "campaign" TEXT,
    "interest" TEXT, "priority" TEXT, "temperature" TEXT, "estimatedValue" DECIMAL(12,2),
    "probability" INTEGER, "stage" "LeadStage" NOT NULL DEFAULT 'NEW', "nextContactAt" TIMESTAMP(3),
    "contactPreference" TEXT, "consentNotes" TEXT, "notes" TEXT, "lostReason" TEXT,
    "convertedAt" TIMESTAMP(3), "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP, "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "LeadActivity" (
    "id" TEXT NOT NULL, "companyId" TEXT NOT NULL, "leadId" TEXT NOT NULL,
    "userId" TEXT, "type" "LeadActivityType" NOT NULL, "description" TEXT NOT NULL,
    "scheduledAt" TIMESTAMP(3), "completedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "LeadActivity_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "UnitOfMeasure_companyId_name_idx" ON "UnitOfMeasure"("companyId", "name");
CREATE UNIQUE INDEX "UnitOfMeasure_companyId_code_key" ON "UnitOfMeasure"("companyId", "code");
CREATE INDEX "SupplierContact_companyId_supplierId_idx" ON "SupplierContact"("companyId", "supplierId");
CREATE INDEX "Lead_companyId_stage_active_idx" ON "Lead"("companyId", "stage", "active");
CREATE INDEX "Lead_companyId_assignedToUserId_nextContactAt_idx" ON "Lead"("companyId", "assignedToUserId", "nextContactAt");
CREATE INDEX "Lead_companyId_email_idx" ON "Lead"("companyId", "email");
CREATE INDEX "Lead_companyId_phone_idx" ON "Lead"("companyId", "phone");
CREATE INDEX "LeadActivity_companyId_leadId_createdAt_idx" ON "LeadActivity"("companyId", "leadId", "createdAt");
CREATE INDEX "LeadActivity_companyId_userId_scheduledAt_idx" ON "LeadActivity"("companyId", "userId", "scheduledAt");
CREATE UNIQUE INDEX "Product_companyId_barcode_key" ON "Product"("companyId", "barcode");
CREATE UNIQUE INDEX "ProductUnitConversion_companyId_barcode_key" ON "ProductUnitConversion"("companyId", "barcode");

ALTER TABLE "UnitOfMeasure" ADD CONSTRAINT "UnitOfMeasure_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Product" ADD CONSTRAINT "Product_unitId_fkey" FOREIGN KEY ("unitId") REFERENCES "UnitOfMeasure"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SupplierContact" ADD CONSTRAINT "SupplierContact_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SupplierContact" ADD CONSTRAINT "SupplierContact_supplierId_fkey" FOREIGN KEY ("supplierId") REFERENCES "Supplier"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_assignedToUserId_fkey" FOREIGN KEY ("assignedToUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_convertedCustomerId_fkey" FOREIGN KEY ("convertedCustomerId") REFERENCES "Customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "LeadActivity" ADD CONSTRAINT "LeadActivity_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LeadActivity" ADD CONSTRAINT "LeadActivity_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "LeadActivity" ADD CONSTRAINT "LeadActivity_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
