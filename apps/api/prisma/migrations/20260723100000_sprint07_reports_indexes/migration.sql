CREATE INDEX "Product_companyId_type_active_minimumStock_idx"
ON "Product"("companyId", "type", "active", "minimumStock");

CREATE INDEX "Sale_companyId_status_completedAt_idx"
ON "Sale"("companyId", "status", "completedAt");

CREATE INDEX "SaleItem_saleId_idx"
ON "SaleItem"("saleId");

CREATE INDEX "SaleItem_productId_idx"
ON "SaleItem"("productId");

CREATE INDEX "Payment_saleId_idx"
ON "Payment"("saleId");

CREATE INDEX "Payment_method_idx"
ON "Payment"("method");
