import { expect, test } from "@playwright/test";

const apiUrl = "http://localhost:3333/api";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/e-mail/i).fill("admin@coragestao.local");
  await page.getByLabel(/senha/i).fill("Cora@12345");
  await page.getByRole("button", { name: /entrar/i }).click();
  await page.waitForTimeout(1_500);
  const cookieNames = (await page.context().cookies()).map(
    (cookie) => cookie.name,
  );
  expect(cookieNames).toContain("cora_access_token");
  expect(cookieNames).toContain("cora_permissions");
  await expect(page).toHaveURL("/");
}

test.describe.serial("Web acceptance through Sprint 04", () => {
  test("web and API health checks respond", async ({ request }) => {
    await expect((await request.get("/health")).json()).resolves.toEqual({
      status: "ok",
    });
    const api = await request.get(`${apiUrl}/health`);
    expect(api.ok()).toBeTruthy();
    await expect(api.json()).resolves.toMatchObject({
      status: "ok",
      database: "ok",
    });
  });

  test("real login exposes the permitted Sprint 03 navigation", async ({
    page,
    request,
  }) => {
    await login(page);
    const token = (await page.context().cookies()).find(
      (cookie) => cookie.name === "cora_access_token",
    )?.value;
    await request.post(`${apiUrl}/modules/preset`, {
      headers: { authorization: `Bearer ${token}` },
      data: { preset: "COMERCIO" },
    });
    await login(page);
    await expect(page.getByRole("link", { name: "Clientes" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Leads" })).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Fornecedores" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Produtos" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Estoque" })).toBeVisible();
  });

  test("creates and finds a customer through the UI", async ({ page }) => {
    const name = `Cliente E2E ${Date.now()}`;
    const updatedName = `${name} Atualizado`;
    await login(page);
    await page.getByRole("link", { name: "Clientes" }).click();
    await page.getByPlaceholder("Nome", { exact: true }).fill(name);
    await page.getByRole("button", { name: "Cadastrar cliente" }).click();
    await expect(page.getByText(name)).toBeVisible();
    const record = page
      .getByTestId("customer-record")
      .filter({ hasText: name });
    await record.getByText("Editar").click();
    await record.locator('input[name="name"]').fill(updatedName);
    await record.getByRole("button", { name: "Salvar alterações" }).click();
    await page.waitForTimeout(1_000);
    await page.goto("/clientes");
    await expect(page.getByText(updatedName)).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByText(updatedName)
      .locator("..")
      .locator("..")
      .getByRole("button", { name: "Inativar" })
      .click();
    await page.waitForTimeout(1_000);
    await page.goto("/clientes?state=inactive");
    await expect(page.getByText(updatedName)).toBeVisible();
    page.once("dialog", (dialog) => dialog.accept());
    await page
      .getByText(updatedName)
      .locator("..")
      .locator("..")
      .getByRole("button", { name: "Reativar" })
      .click();
    await page.waitForTimeout(1_000);
    await page.goto("/clientes");
    await expect(page.getByText(updatedName)).toBeVisible();
  });

  test("creates a lead and schedules a task through the UI", async ({
    page,
  }) => {
    const name = `Lead E2E ${Date.now()}`;
    await login(page);
    await page.getByRole("link", { name: "Leads" }).click();
    await page.getByPlaceholder("Nome", { exact: true }).fill(name);
    await page.getByRole("button", { name: "Cadastrar lead" }).click();
    const lead = page.getByRole("article").filter({ hasText: name });
    await expect(lead).toBeVisible();
    await lead.getByPlaceholder("Nova tarefa").fill("Retornar contato E2E");
    await lead.locator('input[name="scheduledAt"]').fill("2030-01-02T10:00");
    await lead.getByRole("button", { name: "Agendar" }).click();
    await page.waitForTimeout(1_000);
    await page.goto("/leads");
    const updatedLead = page.getByRole("article").filter({ hasText: name });
    await updatedLead.getByRole("link", { name: /detalhes/i }).click();
    await expect(page.getByRole("heading", { name })).toBeVisible();
    await expect(page.getByText("Retornar contato E2E")).toBeVisible();
    await page.getByRole("button", { name: "Concluir" }).click();
    await page.waitForTimeout(1_000);
    await page.reload();
    await expect(page.getByText("Concluída", { exact: true })).toBeVisible();
  });

  test("receives and removes stock with immutable history through the UI", async ({
    page,
  }) => {
    const name = `Produto estoque E2E ${Date.now()}`;
    await login(page);
    await page.getByRole("link", { name: "Produtos" }).click();
    const productForm = page
      .getByRole("button", { name: "Cadastrar item" })
      .locator("..");
    await productForm.getByPlaceholder("Nome").fill(name);
    await productForm
      .locator('select[name="unitId"]')
      .selectOption({ index: 1 });
    await productForm.getByPlaceholder("Preço").fill("10");
    await productForm.getByPlaceholder("Estoque mínimo").fill("2");
    await productForm.getByRole("button", { name: "Cadastrar item" }).click();
    await page.goto("/");
    await page.getByRole("link", { name: "Estoque" }).click();

    const inbound = page
      .getByRole("heading", { name: "Registrar entrada" })
      .locator("..");
    const productId = await inbound
      .locator('select[name="productId"] option')
      .filter({ hasText: name })
      .getAttribute("value");
    expect(productId).toBeTruthy();
    await inbound.locator('select[name="productId"]').selectOption(productId!);
    await inbound.getByPlaceholder("Quantidade recebida").fill("5");
    await inbound
      .getByPlaceholder("Justificativa obrigatória")
      .fill("Entrada E2E");
    await inbound.getByRole("button", { name: "Confirmar" }).click();
    await expect(page.getByText("Entrada registrada.")).toBeVisible();
    await expect(
      page
        .getByRole("article")
        .filter({ hasText: name })
        .filter({ hasText: "Entrada E2E" }),
    ).toBeVisible();

    const outbound = page
      .getByRole("heading", { name: "Registrar saída" })
      .locator("..");
    await outbound.locator('select[name="productId"]').selectOption(productId!);
    await outbound.locator('select[name="type"]').selectOption("DAMAGE");
    await outbound.getByPlaceholder("Quantidade retirada").fill("2");
    await outbound
      .getByPlaceholder("Justificativa obrigatória")
      .fill("Avaria E2E");
    await outbound.getByRole("button", { name: "Confirmar" }).click();
    await expect(page.getByText("Saída registrada.")).toBeVisible();
    const damage = page
      .getByRole("article")
      .filter({ hasText: name })
      .filter({ hasText: "Avaria E2E" });
    await expect(damage).toBeVisible();
    await expect(damage.getByText(/saldo 5 para 3/)).toBeVisible();
  });

  test("disabled inventory hides navigation and blocks its API", async ({
    page,
    request,
  }) => {
    await login(page);
    const token = (await page.context().cookies()).find(
      (cookie) => cookie.name === "cora_access_token",
    )?.value;
    expect(token).toBeTruthy();
    const headers = { authorization: `Bearer ${token}` };
    try {
      const configuration = await (
        await request.get(`${apiUrl}/modules`, { headers })
      ).json();
      const enabledModules = (configuration.enabledModules as string[]).filter(
        (module) => module !== "INVENTORY" && module !== "ADEGA",
      );
      const update = await request.patch(`${apiUrl}/modules`, {
        headers,
        data: { enabledModules, disableConfirmations: ["INVENTORY"] },
      });
      expect(update.ok()).toBeTruthy();
      await login(page);
      await expect(page.getByRole("link", { name: "Estoque" })).toHaveCount(0);
      expect(
        (
          await request.get(`${apiUrl}/inventory/movements`, { headers })
        ).status(),
      ).toBe(403);
    } finally {
      await request.post(`${apiUrl}/modules/preset`, {
        headers,
        data: { preset: "COMERCIO" },
      });
    }
  });

  test("disabled CRM hides navigation and blocks its API", async ({
    page,
    request,
  }) => {
    await login(page);
    const token = (await page.context().cookies()).find(
      (cookie) => cookie.name === "cora_access_token",
    )?.value;
    expect(token).toBeTruthy();
    const headers = { authorization: `Bearer ${token}` };
    try {
      const configuration = await (await request.get(`${apiUrl}/modules`, { headers })).json();
      const enabledModules = (configuration.enabledModules as string[]).filter(
        (module) => module !== "CRM",
      );
      const update = await request.patch(`${apiUrl}/modules`, {
        headers,
        data: { enabledModules, disableConfirmations: ["CRM"] },
      });
      expect(update.ok()).toBeTruthy();
      await login(page);
      const modulesCookie = (await page.context().cookies()).find(
        (cookie) => cookie.name === "cora_modules",
      );
      expect(decodeURIComponent(modulesCookie?.value ?? "").split(",")).not.toContain("CRM");
      await page.goto("/");
      await expect(page.getByRole("link", { name: "Leads" })).toHaveCount(0);
      expect((await request.get(`${apiUrl}/leads`, { headers })).status()).toBe(
        403,
      );
    } finally {
      await request.post(`${apiUrl}/modules/preset`, {
        headers,
        data: { preset: "COMERCIO" },
      });
    }
  });
});
