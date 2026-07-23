import { Prisma } from "@prisma/client";
import { averageTicket, grossProfit } from "./reports-rules";

describe("reports rules", () => {
  it("calculates gross profit from historical cost and base quantity", () => {
    expect(grossProfit([
      { total: new Prisma.Decimal("50.00"), costPrice: new Prisma.Decimal("7.50"), baseQuantity: new Prisma.Decimal("2") },
      { total: new Prisma.Decimal("20.00"), costPrice: new Prisma.Decimal("3.33"), baseQuantity: new Prisma.Decimal("3") },
    ]).toString()).toBe("45.01");
  });

  it("calculates average ticket with commercial rounding", () => {
    expect(averageTicket("100.00", 3).toString()).toBe("33.33");
    expect(averageTicket("100.01", 3).toString()).toBe("33.34");
    expect(averageTicket("100.00", 0).toString()).toBe("0");
  });
});
