import { expect, test } from "@playwright/test";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/e-mail/i).fill("admin@coragestao.local");
  await page.getByLabel(/senha/i).fill("Cora@12345");
  await page.getByRole("button", { name: /entrar/i }).click();
  await expect(page).toHaveURL("/");
}

test("modular setup wizard applies clinic preset and stores module options", async ({ page, request }) => {
  await login(page);
  const token = (await page.context().cookies()).find((cookie) => cookie.name === "cora_access_token")?.value;
  const headers = { authorization: `Bearer ${token}` };
  try {
    await page.getByRole("link", { name: /Configurar modulos/i }).click();
    await expect(page.getByRole("heading", { name: "Monte seu CORA" })).toBeVisible();
    await expect(page.getByTestId("module-preset")).toHaveCount(5);

    await page.getByTestId("module-preset").filter({ hasText: "Clinica com agenda" }).getByRole("button", { name: "Aplicar" }).click();
    await expect(page.getByRole("status")).toContainText("Configuracao salva.");
    await expect(page.getByRole("checkbox", { name: /Pacote para clinicas/i })).toBeChecked();
    await expect(page.getByRole("checkbox", { name: /Prontuario clinico/i })).toBeDisabled();

    await page.getByRole("checkbox", { name: /Exigir caixa aberto/i }).check();
    await page.getByRole("button", { name: "Salvar configuracao" }).click();
    await expect(page.getByRole("status")).toContainText("Configuracao salva.");
    const modulesCookie = (await page.context().cookies()).find((cookie) => cookie.name === "cora_modules");
    expect(decodeURIComponent(modulesCookie?.value ?? "").split(",")).toContain("CLINIC");
  } finally {
    await request.post("http://localhost:3333/api/modules/preset", { headers, data: { preset: "COMERCIO" } });
  }
});
