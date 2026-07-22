ALTER TYPE "InventoryMovementType" ADD VALUE 'DAMAGE';

ALTER TABLE "InventoryMovement"
ADD COLUMN "inventoryCountId" TEXT,
ADD COLUMN "balanceBefore" DECIMAL(14,3) NOT NULL DEFAULT 0,
ADD COLUMN "balanceAfter" DECIMAL(14,3) NOT NULL DEFAULT 0,
ADD COLUMN "origin" TEXT NOT NULL DEFAULT 'LEGACY',
ADD COLUMN "originId" TEXT;

CREATE TABLE "InventoryCount" (
  "id" TEXT NOT NULL,
  "companyId" TEXT NOT NULL,
  "userId" TEXT NOT NULL,
  "notes" TEXT,
  "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "InventoryCount_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "InventoryCountItem" (
  "id" TEXT NOT NULL,
  "inventoryCountId" TEXT NOT NULL,
  "productId" TEXT NOT NULL,
  "expectedQuantity" DECIMAL(14,3) NOT NULL,
  "countedQuantity" DECIMAL(14,3) NOT NULL,
  "difference" DECIMAL(14,3) NOT NULL,
  CONSTRAINT "InventoryCountItem_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "InventoryMovement_companyId_type_createdAt_idx"
ON "InventoryMovement"("companyId", "type", "createdAt");
CREATE INDEX "InventoryMovement_inventoryCountId_idx"
ON "InventoryMovement"("inventoryCountId");
CREATE INDEX "InventoryCount_companyId_createdAt_idx"
ON "InventoryCount"("companyId", "createdAt");
CREATE UNIQUE INDEX "InventoryCountItem_inventoryCountId_productId_key"
ON "InventoryCountItem"("inventoryCountId", "productId");
CREATE INDEX "InventoryCountItem_productId_idx"
ON "InventoryCountItem"("productId");

ALTER TABLE "InventoryMovement"
ADD CONSTRAINT "InventoryMovement_inventoryCountId_fkey"
FOREIGN KEY ("inventoryCountId") REFERENCES "InventoryCount"("id")
ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "InventoryCount"
ADD CONSTRAINT "InventoryCount_companyId_fkey"
FOREIGN KEY ("companyId") REFERENCES "Company"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "InventoryCount"
ADD CONSTRAINT "InventoryCount_userId_fkey"
FOREIGN KEY ("userId") REFERENCES "User"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "InventoryCountItem"
ADD CONSTRAINT "InventoryCountItem_inventoryCountId_fkey"
FOREIGN KEY ("inventoryCountId") REFERENCES "InventoryCount"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;

ALTER TABLE "InventoryCountItem"
ADD CONSTRAINT "InventoryCountItem_productId_fkey"
FOREIGN KEY ("productId") REFERENCES "Product"("id")
ON DELETE RESTRICT ON UPDATE CASCADE;
