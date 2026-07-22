import { expect, test } from "@playwright/test";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/e-mail/i).fill("admin@coragestao.local");
  await page.getByLabel(/senha/i).fill("Cora@12345");
  await page.getByRole("button", { name: /entrar/i }).click();
  await expect(page).toHaveURL("/");
}

test("critical finance UI flow: payable, partial settlement, cash movement and closing difference", async ({ page }) => {
  await login(page);
  await page.getByRole("link", { name: "Financeiro" }).click();
  await expect(page.getByRole("heading", { name: "Financeiro e caixa" })).toBeVisible();

  if (await page.getByRole("button", { name: "Abrir caixa" }).isVisible()) {
    await page.getByLabel("Saldo inicial").fill("100,00");
    await page.getByRole("button", { name: "Abrir caixa" }).click();
  }

  const suffix = Date.now();
  const payableForm = page.getByRole("button", { name: "Criar conta" }).locator("..");
  await payableForm.getByPlaceholder("Descrição").fill(`Conta E2E ${suffix}`);
  await payableForm.getByLabel("Valor").fill("100,00");
  await payableForm.locator('input[name="dueDate"]').fill("2099-01-01");
  await payableForm.getByRole("button", { name: "Criar conta" }).click();
  await expect(page.getByRole("status")).toContainText("Conta criada.");
  const account = page.getByTestId("financial-account").filter({ hasText: `Conta E2E ${suffix}` });
  await expect(account).toContainText("R$ 100,00 pendente");
  await account.getByLabel("Valor parcial").fill("40,00");
  await account.getByRole("button", { name: "Pagar" }).click();
  await expect(page.getByTestId("financial-account").filter({ hasText: `Conta E2E ${suffix}` })).toContainText("R$ 60,00 pendente");

  const cash = page.getByTestId("cash-register");
  await cash.locator('select[name="type"]').selectOption("IN");
  await cash.getByLabel("Valor").fill("10,00");
  await cash.getByPlaceholder("Descrição").fill("Reforço E2E");
  await cash.getByRole("button", { name: "Registrar movimento" }).click();
  await expect(page.getByText("Reforço E2E · MANUAL_IN")).toBeVisible();
  await page.getByRole("button", { name: "Conciliar movimentos automáticos" }).click();
  const expectedText = await page.getByTestId("cash-register").textContent();
  expect(expectedText).toContain("saldo esperado");
  const expectedMatch = expectedText?.match(/saldo esperado\s+R\$\s*([\d.]+,\d{2})/i);
  expect(expectedMatch).toBeTruthy();
  await cash.getByLabel("Saldo contado").fill(expectedMatch![1]!);
  await cash.getByRole("button", { name: "Fechar caixa" }).click();
  await expect(page.getByTestId("cash-close").first()).toContainText("Divergência");
  await expect(page.getByTestId("cash-close").first()).toContainText("R$ 0,00");
});
