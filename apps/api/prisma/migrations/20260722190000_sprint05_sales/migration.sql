ALTER TABLE "Company" ADD COLUMN "saleCounter" INTEGER NOT NULL DEFAULT 0;

ALTER TABLE "Sale"
  ALTER COLUMN "number" DROP NOT NULL,
  ADD COLUMN "changeAmount" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN "completedAt" TIMESTAMP(3),
  ADD COLUMN "discountAuthorUserId" TEXT;

ALTER TABLE "SaleItem"
  ADD COLUMN "presentationId" TEXT,
  ADD COLUMN "presentationName" TEXT,
  ADD COLUMN "conversionFactor" DECIMAL(14,3) NOT NULL DEFAULT 1,
  ADD COLUMN "baseQuantity" DECIMAL(14,3) NOT NULL DEFAULT 0,
  ADD COLUMN "costPrice" DECIMAL(12,2) NOT NULL DEFAULT 0,
  ADD COLUMN "surcharge" DECIMAL(12,2) NOT NULL DEFAULT 0;

UPDATE "SaleItem" SET "baseQuantity" = "quantity" WHERE "baseQuantity" = 0;

ALTER TABLE "Payment"
  ADD COLUMN "tenderedAmount" DECIMAL(12,2),
  ADD COLUMN "reference" TEXT,
  ADD COLUMN "manuallyConfirmed" BOOLEAN NOT NULL DEFAULT false,
  ADD COLUMN "externalReversalPending" BOOLEAN NOT NULL DEFAULT false;

ALTER TABLE "AccountReceivable"
  ADD COLUMN "installmentNumber" INTEGER,
  ADD COLUMN "canceledAt" TIMESTAMP(3);

ALTER TABLE "CashMovement" ADD COLUMN "reversalOfId" TEXT;

CREATE TABLE "CatalogBarcode" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "code" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "presentationId" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "CatalogBarcode_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "SaleIdempotency" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "saleId" TEXT NOT NULL,
  "key" TEXT NOT NULL,
  "requestHash" TEXT NOT NULL,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "SaleIdempotency_pkey" PRIMARY KEY ("id")
);

INSERT INTO "CatalogBarcode" ("id", "companyId", "code", "productId", "createdAt")
SELECT 'legacy-product-' || "id", "companyId", "barcode", "id", CURRENT_TIMESTAMP
FROM "Product" WHERE "barcode" IS NOT NULL;

INSERT INTO "CatalogBarcode" ("id", "companyId", "code", "productId", "presentationId", "createdAt")
SELECT 'legacy-presentation-' || p."id", p."companyId", p."barcode", p."productId", p."id", CURRENT_TIMESTAMP
FROM "ProductUnitConversion" p WHERE p."barcode" IS NOT NULL;

CREATE UNIQUE INDEX "CatalogBarcode_companyId_code_key" ON "CatalogBarcode"("companyId", "code");
CREATE INDEX "CatalogBarcode_companyId_productId_idx" ON "CatalogBarcode"("companyId", "productId");
CREATE UNIQUE INDEX "SaleIdempotency_saleId_key" ON "SaleIdempotency"("saleId");
CREATE UNIQUE INDEX "SaleIdempotency_companyId_key_key" ON "SaleIdempotency"("companyId", "key");
CREATE INDEX "CashMovement_reversalOfId_idx" ON "CashMovement"("reversalOfId");

ALTER TABLE "Sale" ADD CONSTRAINT "Sale_discountAuthorUserId_fkey"
  FOREIGN KEY ("discountAuthorUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SaleItem" ADD CONSTRAINT "SaleItem_presentationId_fkey"
  FOREIGN KEY ("presentationId") REFERENCES "ProductUnitConversion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "CatalogBarcode" ADD CONSTRAINT "CatalogBarcode_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CatalogBarcode" ADD CONSTRAINT "CatalogBarcode_productId_fkey"
  FOREIGN KEY ("productId") REFERENCES "Product"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CatalogBarcode" ADD CONSTRAINT "CatalogBarcode_presentationId_fkey"
  FOREIGN KEY ("presentationId") REFERENCES "ProductUnitConversion"("id") ON DELETE SET NULL ON UPDATE CASCADE;
ALTER TABLE "SaleIdempotency" ADD CONSTRAINT "SaleIdempotency_companyId_fkey"
  FOREIGN KEY ("companyId") REFERENCES "Company"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "SaleIdempotency" ADD CONSTRAINT "SaleIdempotency_saleId_fkey"
  FOREIGN KEY ("saleId") REFERENCES "Sale"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
ALTER TABLE "CashMovement" ADD CONSTRAINT "CashMovement_reversalOfId_fkey"
  FOREIGN KEY ("reversalOfId") REFERENCES "CashMovement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TYPE "PaymentMethod" RENAME TO "PaymentMethod_old";
CREATE TYPE "PaymentMethod" AS ENUM ('CASH', 'PIX', 'DEBIT_CARD', 'CREDIT_CARD', 'STORE_CREDIT');
ALTER TABLE "Payment" ALTER COLUMN "method" TYPE "PaymentMethod" USING ("method"::text::"PaymentMethod");
ALTER TABLE "AccountReceivable" ALTER COLUMN "paymentMethod" TYPE "PaymentMethod" USING ("paymentMethod"::text::"PaymentMethod");
ALTER TABLE "CashMovement" ALTER COLUMN "method" TYPE "PaymentMethod" USING ("method"::text::"PaymentMethod");
DROP TYPE "PaymentMethod_old";
