import { BadRequestException } from "@nestjs/common";
import { FinancialStatus } from "@prisma/client";
import { accountStatus, expectedCash, remaining, validateSettlement } from "./finance-rules";

describe("finance rules", () => {
  it("calculates remaining value and partial status", () => {
    expect(remaining("100.00", "35.55").toString()).toBe("64.45");
    expect(accountStatus("100", "35.55", new Date("2099-01-01"))).toBe(FinancialStatus.PENDING);
  });
  it("marks paid and overdue accounts", () => {
    expect(accountStatus("10", "10", new Date("2020-01-01"))).toBe(FinancialStatus.PAID);
    expect(accountStatus("10", "1", new Date("2020-01-01"), new Date("2020-01-02"))).toBe(FinancialStatus.OVERDUE);
  });
  it("rejects zero and values above the outstanding balance", () => {
    expect(() => validateSettlement("10", "0", "0")).toThrow(BadRequestException);
    expect(() => validateSettlement("10", "8", "2.01")).toThrow("saldo pendente");
  });
  it("calculates expected cash with inflows and outflows", () => {
    expect(expectedCash("100", ["50.25", "-20.10"]).toString()).toBe("130.15");
  });
});
