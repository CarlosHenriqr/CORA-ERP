import { expect, test } from "@playwright/test";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/e-mail/i).fill("admin@coragestao.local");
  await page.getByLabel(/senha/i).fill("Cora@12345");
  await page.getByRole("button", { name: /entrar/i }).click();
  await expect(page).toHaveURL("/");
}

test("dashboard and reports UI expose MVP indicators with filters", async ({ page }) => {
  await login(page);
  await expect(page.getByText("Lucro bruto estimado")).toBeVisible();
  await expect(page.getByText("Inadimplencia")).toBeVisible();
  await page.getByRole("link", { name: "Relatorios" }).click();
  await expect(page.getByRole("heading", { name: "Relatorios gerenciais" })).toBeVisible();
  await expect(page.getByTestId("report-card")).toHaveCount(7);
  await page.getByLabel("Data inicial").fill("2026-01-01");
  await page.getByLabel("Data final").fill("2026-12-31");
  await page.getByLabel("Forma de pagamento").selectOption("CASH");
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page).toHaveURL(/paymentMethod=CASH/);
  await expect(page.getByRole("heading", { name: "Vendas" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Estoque baixo" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Financeiro" })).toBeVisible();
});
