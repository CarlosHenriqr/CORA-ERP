import { expect, test } from "@playwright/test";

const apiUrl = "http://localhost:3333/api";

async function login(page: import("@playwright/test").Page) {
  await page.goto("/login");
  await page.getByLabel(/e-mail/i).fill("admin@coragestao.local");
  await page.getByLabel(/senha/i).fill("Cora@12345");
  await page.getByRole("button", { name: /entrar/i }).click();
  await expect(page).toHaveURL("/");
  return (await page.context().cookies()).find((cookie) => cookie.name === "cora_access_token")!.value;
}

test("critical PDV UI flow: barcode, persisted draft, mixed payment, receipt and cancellation", async ({ page, request }) => {
  const token = await login(page); const headers = { authorization: `Bearer ${token}` }; const suffix = Date.now();
  await request.post(`${apiUrl}/modules/preset`, { headers, data: { preset: "COMERCIO" } });
  await login(page);
  const units = await (await request.get(`${apiUrl}/catalog/units`, { headers })).json();
  const barcode = `789${suffix}`;
  const productResponse = await request.post(`${apiUrl}/catalog/products`, { headers, data: { name: `Produto PDV E2E ${suffix}`, type: "PRODUCT", unitId: units[0].id, barcode, costPrice: 3, salePrice: 10, minimumStock: 0 } });
  expect(productResponse.ok()).toBeTruthy(); const product = await productResponse.json();
  expect((await request.post(`${apiUrl}/inventory/movements/inbound`, { headers, data: { productId: product.id, type: "PURCHASE", quantity: 2, reason: "Carga E2E PDV" } })).ok()).toBeTruthy();

  await page.goto("/"); await page.getByRole("link", { name: "Vendas" }).click();
  await page.getByRole("button", { name: "Criar carrinho" }).click();
  await page.getByLabel("Código de barras").fill(barcode);
  await page.getByRole("button", { name: "Adicionar código" }).click();
  await expect(page.getByTestId("sale-item").filter({ hasText: `Produto PDV E2E ${suffix}` })).toBeVisible();
  const draftUrl = page.url(); await page.reload(); expect(page.url()).toBe(draftUrl);
  await expect(page.getByTestId("sale-item").filter({ hasText: `Produto PDV E2E ${suffix}` })).toBeVisible();

  await page.getByLabel("Dinheiro aplicado").fill("4");
  await page.getByLabel("Dinheiro entregue").fill("5");
  await page.getByLabel("PIX aplicado").fill("6");
  await page.getByText("PIX confirmado", { exact: true }).click();
  await page.getByRole("button", { name: "Concluir venda" }).click();
  await expect(page).toHaveURL(/\/vendas\/[a-z0-9]+/);
  await expect(page.getByText("COMPROVANTE NÃO FISCAL — não substitui NFC-e, NF-e ou NFS-e")).toBeVisible();
  await expect(page.getByText(/Troco: R\$\s*1,00/)).toBeVisible();
  await expect(page.getByText(/PIX: R\$\s*6,00/)).toBeVisible();

  await page.getByPlaceholder("Motivo do cancelamento").fill("Cancelamento E2E");
  await page.getByRole("button", { name: "Cancelar venda" }).click();
  await expect(page.getByText("Venda cancelada.")).toBeVisible();
  await expect(page.getByText("Cancelada: Cancelamento E2E")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Cancelada: Cancelamento E2E")).toBeVisible();
});
