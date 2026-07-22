UPDATE "Company" company
SET "saleCounter" = GREATEST(
  company."saleCounter",
  COALESCE((SELECT MAX(sale."number") FROM "Sale" sale WHERE sale."companyId" = company."id"), 0)
);
