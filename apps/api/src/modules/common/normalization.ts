import { BadRequestException } from "@nestjs/common";

export function normalizeText(value?: string | null) {
  const normalized = value?.trim();
  return normalized || undefined;
}

export function normalizeEmail(value?: string | null) {
  return normalizeText(value)?.toLowerCase();
}

export function normalizeDigits(value?: string | null) {
  const normalized = value?.replace(/\D/g, "");
  return normalized || undefined;
}

export function normalizeCode(value?: string | null) {
  return normalizeText(value)?.toUpperCase();
}

export function normalizeBrazilianDocument(value?: string | null) {
  const document = normalizeDigits(value);
  if (!document) {
    return undefined;
  }
  if (!isValidCpf(document) && !isValidCnpj(document)) {
    throw new BadRequestException("Invalid CPF or CNPJ");
  }
  return document;
}

function isValidCpf(value: string) {
  if (value.length !== 11 || /^(\d)\1+$/.test(value)) {
    return false;
  }
  const digits = value.split("").map(Number);
  const first = cpfDigit(digits.slice(0, 9));
  const second = cpfDigit([...digits.slice(0, 9), first]);
  return first === digits[9] && second === digits[10];
}

function cpfDigit(digits: number[]) {
  const sum = digits.reduce(
    (total, digit, index) => total + digit * (digits.length + 1 - index),
    0,
  );
  const remainder = (sum * 10) % 11;
  return remainder === 10 ? 0 : remainder;
}

function isValidCnpj(value: string) {
  if (value.length !== 14 || /^(\d)\1+$/.test(value)) {
    return false;
  }
  const digits = value.split("").map(Number);
  const first = cnpjDigit(
    digits.slice(0, 12),
    [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
  );
  const second = cnpjDigit(
    [...digits.slice(0, 12), first],
    [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2],
  );
  return first === digits[12] && second === digits[13];
}

function cnpjDigit(digits: number[], weights: number[]) {
  const sum = digits.reduce(
    (total, digit, index) => total + digit * (weights[index] ?? 0),
    0,
  );
  const remainder = sum % 11;
  return remainder < 2 ? 0 : 11 - remainder;
}
