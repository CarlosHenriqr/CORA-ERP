-- DropForeignKey
ALTER TABLE "FinancialAttachment" DROP CONSTRAINT "FinancialAttachment_accountPayableId_fkey";

-- DropForeignKey
ALTER TABLE "FinancialAttachment" DROP CONSTRAINT "FinancialAttachment_accountReceivableId_fkey";

-- DropForeignKey
ALTER TABLE "FinancialSettlement" DROP CONSTRAINT "FinancialSettlement_accountPayableId_fkey";

-- DropForeignKey
ALTER TABLE "FinancialSettlement" DROP CONSTRAINT "FinancialSettlement_accountReceivableId_fkey";

-- AddForeignKey
ALTER TABLE "FinancialSettlement" ADD CONSTRAINT "FinancialSettlement_accountPayableId_fkey" FOREIGN KEY ("accountPayableId") REFERENCES "AccountPayable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialSettlement" ADD CONSTRAINT "FinancialSettlement_accountReceivableId_fkey" FOREIGN KEY ("accountReceivableId") REFERENCES "AccountReceivable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialAttachment" ADD CONSTRAINT "FinancialAttachment_accountPayableId_fkey" FOREIGN KEY ("accountPayableId") REFERENCES "AccountPayable"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "FinancialAttachment" ADD CONSTRAINT "FinancialAttachment_accountReceivableId_fkey" FOREIGN KEY ("accountReceivableId") REFERENCES "AccountReceivable"("id") ON DELETE SET NULL ON UPDATE CASCADE;
