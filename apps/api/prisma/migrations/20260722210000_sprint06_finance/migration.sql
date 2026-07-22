CREATE TYPE "FinancialCategoryType" AS ENUM ('PAYABLE', 'RECEIVABLE', 'BOTH');
CREATE TYPE "FinancialSettlementType" AS ENUM ('PAYMENT', 'RECEIPT');

ALTER TABLE "AccountPayable"
  ADD COLUMN "categoryId" TEXT,
  ADD COLUMN "paidAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN "canceledAt" TIMESTAMP(3);

ALTER TABLE "AccountReceivable"
  ADD COLUMN "description" TEXT NOT NULL DEFAULT 'Recebimento',
  ADD COLUMN "categoryId" TEXT,
  ADD COLUMN "paidAt" TIMESTAMP(3);

CREATE TABLE "FinancialCategory" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "name" TEXT NOT NULL,
  "type" "FinancialCategoryType" NOT NULL DEFAULT 'BOTH',
  "active" BOOLEAN NOT NULL DEFAULT true,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updatedAt" TIMESTAMP(3) NOT NULL,
  CONSTRAINT "FinancialCategory_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "FinancialSettlement" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "accountPayableId" TEXT,
  "accountReceivableId" TEXT,
  "cashMovementId" TEXT,
  "type" "FinancialSettlementType" NOT NULL,
  "method" "PaymentMethod" NOT NULL,
  "amount" DECIMAL(12,2) NOT NULL,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FinancialSettlement_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FinancialSettlement_account_check" CHECK (num_nonnulls("accountPayableId", "accountReceivableId") = 1),
  CONSTRAINT "FinancialSettlement_amount_check" CHECK ("amount" > 0)
);

CREATE TABLE "FinancialAttachment" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "accountPayableId" TEXT,
  "accountReceivableId" TEXT,
  "storageKey" TEXT NOT NULL,
  "originalName" TEXT NOT NULL,
  "mimeType" TEXT NOT NULL,
  "size" INTEGER NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "FinancialAttachment_pkey" PRIMARY KEY ("id"),
  CONSTRAINT "FinancialAttachment_account_check" CHECK (num_nonnulls("accountPayableId", "accountReceivableId") = 1),
  CONSTRAINT "FinancialAttachment_size_check" CHECK ("size" > 0 AND "size" <= 5242880)
);

CREATE UNIQUE INDEX "FinancialCategory_companyId_name_key" ON "FinancialCategory"("companyId", "name");
CREATE INDEX "FinancialCategory_companyId_active_idx" ON "FinancialCategory"("companyId", "active");
CREATE UNIQUE INDEX "FinancialSettlement_cashMovementId_key" ON "FinancialSettlement"("cashMovementId");
CREATE INDEX "FinancialSettlement_companyId_createdAt_idx" ON "FinancialSettlement"("companyId", "createdAt");
CREATE INDEX "FinancialSettlement_accountPayableId_idx" ON "FinancialSettlement"("accountPayableId");
CREATE INDEX "FinancialSettlement_accountReceivableId_idx" ON "FinancialSettlement"("accountReceivableId");
CREATE UNIQUE INDEX "FinancialAttachment_storageKey_key" ON "FinancialAttachment"("storageKey");
CREATE INDEX "FinancialAttachment_companyId_createdAt_idx" ON "FinancialAttachment"("companyId", "createdAt");
CREATE INDEX "FinancialAttachment_accountPayableId_idx" ON "FinancialAttachment"("accountPayableId");
CREATE INDEX "FinancialAttachment_accountReceivableId_idx" ON "FinancialAttachment"("accountReceivableId");
CREATE INDEX "AccountPayable_companyId_status_dueDate_idx" ON "AccountPayable"("companyId", "status", "dueDate");
CREATE INDEX "AccountReceivable_companyId_status_dueDate_idx" ON "AccountReceivable"("companyId", "status", "dueDate");
CREATE UNIQUE INDEX "CashRegister_one_open_per_company" ON "CashRegister"("companyId") WHERE "status" = 'OPEN';

ALTER TABLE "AccountPayable" ADD CONSTRAINT "AccountPayable_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "FinancialCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "AccountReceivable" ADD CONSTRAINT "AccountReceivable_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "FinancialCategory"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CashRegister" ADD CONSTRAINT "CashRegister_openedByUserId_fkey" FOREIGN KEY ("openedByUserId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CashRegister" ADD CONSTRAINT "CashRegister_closedByUserId_fkey" FOREIGN KEY ("closedByUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "FinancialCategory" ADD CONSTRAINT "FinancialCategory_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialSettlement" ADD CONSTRAINT "FinancialSettlement_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialSettlement" ADD CONSTRAINT "FinancialSettlement_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialSettlement" ADD CONSTRAINT "FinancialSettlement_accountPayableId_fkey" FOREIGN KEY ("accountPayableId") REFERENCES "AccountPayable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialSettlement" ADD CONSTRAINT "FinancialSettlement_accountReceivableId_fkey" FOREIGN KEY ("accountReceivableId") REFERENCES "AccountReceivable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialSettlement" ADD CONSTRAINT "FinancialSettlement_cashMovementId_fkey" FOREIGN KEY ("cashMovementId") REFERENCES "CashMovement"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "FinancialAttachment" ADD CONSTRAINT "FinancialAttachment_companyId_fkey" FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialAttachment" ADD CONSTRAINT "FinancialAttachment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialAttachment" ADD CONSTRAINT "FinancialAttachment_accountPayableId_fkey" FOREIGN KEY ("accountPayableId") REFERENCES "AccountPayable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "FinancialAttachment" ADD CONSTRAINT "FinancialAttachment_accountReceivableId_fkey" FOREIGN KEY ("accountReceivableId") REFERENCES "AccountReceivable"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
