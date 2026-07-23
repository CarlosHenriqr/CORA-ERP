import { expect, test } from "@playwright/test";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/e-mail/i).fill("admin@coragestao.local");
  await page.getByLabel(/senha/i).fill("Cora@12345");
  await page.getByRole("button", { name: /entrar/i }).click();
  await expect(page).toHaveURL("/");
}

test("clinic package supports professionals, insurance, payouts and agenda UI", async ({ page, request }) => {
  await login(page);
  const token = (await page.context().cookies()).find((cookie) => cookie.name === "cora_access_token")?.value;
  const headers = { authorization: `Bearer ${token}` };
  await request.post("http://localhost:3333/api/modules/preset", {
    headers,
    data: { preset: "CLINICA_AGENDA" },
  });
  await page.context().addCookies([
    {
      name: "cora_modules",
      value: "CORE,CUSTOMERS,CRM,CATALOG,SALES,FINANCE,REPORTS,CLINIC",
      domain: "localhost",
      path: "/",
    },
  ]);
  const suffix = Date.now();
  await request.post("http://localhost:3333/api/customers", {
    headers,
    data: { name: `Paciente UI ${suffix}` },
  });
  await request.post("http://localhost:3333/api/catalog/products", {
    headers,
    data: {
      name: `Sessao UI ${suffix}`,
      type: "SERVICE",
      salePrice: 200,
      costPrice: 0,
    },
  });

  await page.goto("/clinica");
  await expect(page.getByRole("heading", { name: "Pacote clinico" })).toBeVisible();

  await page.getByPlaceholder("Nome", { exact: true }).fill(`Profissional UI ${suffix}`);
  await page.getByPlaceholder("Conselho/registro").fill("CRP UI");
  await page.getByRole("button", { name: "Criar profissional" }).click();
  await expect(page.locator("li", { hasText: `Profissional UI ${suffix}` })).toBeVisible();

  await page.getByPlaceholder("Nome do convenio").fill(`Convenio UI ${suffix}`);
  await page.getByRole("button", { name: "Criar convenio" }).click();
  await expect(page.locator("li", { hasText: `Convenio UI ${suffix}` })).toBeVisible();

  await page.getByPlaceholder("Sala").fill(`Sala UI ${suffix}`);
  await page.getByRole("button", { name: "Criar sala" }).click();
  await expect(page.locator("li", { hasText: `Sala UI ${suffix}` })).toBeVisible();

  await page.getByLabel("Profissional").last().selectOption({ label: `Profissional UI ${suffix}` });
  await page.getByLabel("Convenio").last().selectOption({ label: `Convenio UI ${suffix}` });
  await page.locator('select[name="type"]').selectOption("PERCENTAGE");
  await page.getByPlaceholder("Valor").last().fill("50");
  await page.getByRole("button", { name: "Salvar regra" }).click();
  await expect(page.getByText(`Profissional UI ${suffix} · Convenio UI ${suffix}`)).toBeVisible();

  await page.getByLabel("Paciente/cliente").selectOption({ label: `Paciente UI ${suffix}` });
  await page.getByLabel("Profissional").first().selectOption({ label: `Profissional UI ${suffix}` });
  await page.getByLabel("Convenio").first().selectOption({ label: `Convenio UI ${suffix}` });
  await page.getByLabel("Servico").selectOption({ label: `Sessao UI ${suffix}` });
  await page.getByLabel("Sala opcional").selectOption({ label: `Sala UI ${suffix}` });
  await page.locator('input[name="scheduledStart"]').fill("2099-02-01T10:00");
  await page.locator('input[name="scheduledEnd"]').fill("2099-02-01T11:00");
  await page.getByPlaceholder("Valor").first().fill("200");
  await page.getByRole("button", { name: "Agendar" }).click();
  await expect(page.getByText(`Paciente UI ${suffix} · Sessao UI ${suffix}`)).toBeVisible();

  const appointment = page.locator("article", {
    hasText: `Paciente UI ${suffix} · Sessao UI ${suffix}`,
  });
  await appointment.getByRole("button", { name: "Realizado" }).click();
  await expect(appointment.getByText(/Repasse CALCULATED/)).toBeVisible();
  await expect(appointment.getByText(/100,00/)).toBeVisible();

  await page.goto("/configuracoes/modulos");
  await expect(page.getByText(/registros deste modulo/i).first()).toBeVisible();
  await expect(page.getByText(/Confirmo que entendi/i).first()).toBeVisible();
});
