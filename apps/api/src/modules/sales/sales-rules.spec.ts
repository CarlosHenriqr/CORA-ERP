import { calculateChange, calculateSaleLine, hasCreditLimit, splitInstallmentAmounts } from "./sales-rules";

describe("Sprint 05 sale rules", () => {
  it("rounds commercially per item", () => expect(calculateSaleLine("3.335", "1", "1", "1").total.toString()).toBe("3.34"));
  it("converts presentation quantity to base stock", () => expect(calculateSaleLine("20", "2.5", "6", "3").baseQuantity.toString()).toBe("15"));
  it("applies discount and surcharge after rounded subtotal", () => expect(calculateSaleLine("10.005", "2", "1", "1", "1.01", ".50").total.toString()).toBe("19.5"));
  it("rejects discount above item subtotal", () => expect(() => calculateSaleLine("10", "1", "1", "1", "10.01")).toThrow("Desconto"));
  it("calculates cash change without increasing applied revenue", () => expect(calculateChange("19.50", "20").toString()).toBe("0.5"));
  it("splits installments preserving exact cents", () => expect(splitInstallmentAmounts("10", 3).map(String)).toEqual(["3.33", "3.33", "3.34"]));
  it("checks available customer credit", () => { expect(hasCreditLimit("100", "75", "25")).toBe(true); expect(hasCreditLimit("100", "75", "25.01")).toBe(false); });
});
