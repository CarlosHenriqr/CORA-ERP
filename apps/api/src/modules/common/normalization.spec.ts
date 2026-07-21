import { BadRequestException } from "@nestjs/common";
import {
  normalizeBrazilianDocument,
  normalizeCode,
  normalizeDigits,
  normalizeEmail,
  normalizeText,
} from "./normalization";

describe("normalization", () => {
  it("normalizes text, e-mail, digits and codes", () => {
    expect(normalizeText("  Ana Silva  ")).toBe("Ana Silva");
    expect(normalizeEmail("  ANA@EXAMPLE.COM ")).toBe("ana@example.com");
    expect(normalizeDigits("(11) 99999-0000")).toBe("11999990000");
    expect(normalizeCode(" sku-01 ")).toBe("SKU-01");
  });

  it("accepts valid CPF/CNPJ and rejects invalid documents", () => {
    expect(normalizeBrazilianDocument("529.982.247-25")).toBe("52998224725");
    expect(normalizeBrazilianDocument("04.252.011/0001-10")).toBe(
      "04252011000110",
    );
    expect(() => normalizeBrazilianDocument("111.111.111-11")).toThrow(
      BadRequestException,
    );
  });
});
