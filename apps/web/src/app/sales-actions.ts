"use server";

import { randomUUID } from "crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { coraApi } from "@/lib/cora-api";

type Draft = { id: string; customerId?: string; items: Array<{ id: string; productId: string; presentationId?: string; quantity: string; discount: string; surcharge: string }> };
const value = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

export async function createSaleDraft(form: FormData) {
  return run("/vendas", async () => {
    const draft = await coraApi<{ id: string }>("/sales/drafts", { method: "POST", body: JSON.stringify({ customerId: value(form, "customerId") || undefined }) });
    return `/vendas?draft=${draft.id}`;
  });
}

export async function addSaleItem(form: FormData) {
  const draftId = value(form, "draftId");
  return run(`/vendas?draft=${draftId}`, async () => {
    const draft = await coraApi<Draft>(`/sales/drafts/${draftId}`);
    const [productId, presentationId] = value(form, "catalogItem").split("|");
    if (!productId) throw new Error("Selecione produto ou serviço");
    const items = draft.items.map(toItem);
    items.push({ productId, presentationId: presentationId || undefined, quantity: value(form, "quantity"), discount: value(form, "discount") || "0", surcharge: value(form, "surcharge") || "0" });
    await coraApi(`/sales/drafts/${draftId}`, { method: "PATCH", body: JSON.stringify({ items }) });
    return `/vendas?draft=${draftId}&success=${encodeURIComponent("Item adicionado.")}`;
  });
}

export async function addSaleItemByBarcode(form: FormData) {
  const draftId = value(form, "draftId");
  return run(`/vendas?draft=${draftId}`, async () => {
    const code = value(form, "barcode");
    const [draft, found] = await Promise.all([coraApi<Draft>(`/sales/drafts/${draftId}`), coraApi<{ productId: string; presentationId?: string }>(`/catalog/barcodes/${encodeURIComponent(code)}`)]);
    const items = draft.items.map(toItem);
    items.push({ productId: found.productId, presentationId: found.presentationId || undefined, quantity: value(form, "quantity") || "1", discount: "0", surcharge: "0" });
    await coraApi(`/sales/drafts/${draftId}`, { method: "PATCH", body: JSON.stringify({ items }) });
    return `/vendas?draft=${draftId}&success=${encodeURIComponent("Código adicionado.")}`;
  });
}

export async function removeSaleItem(form: FormData) {
  const draftId = value(form, "draftId");
  const itemId = value(form, "itemId");
  return run(`/vendas?draft=${draftId}`, async () => {
    const draft = await coraApi<Draft>(`/sales/drafts/${draftId}`);
    const items = draft.items.filter((item) => item.id !== itemId).map(toItem);
    if (!items.length) throw new Error("Rascunho deve possuir ao menos um item");
    await coraApi(`/sales/drafts/${draftId}`, { method: "PATCH", body: JSON.stringify({ items }) });
    return `/vendas?draft=${draftId}`;
  });
}

export async function selectSaleCustomer(form: FormData) {
  const draftId = value(form, "draftId");
  return run(`/vendas?draft=${draftId}`, async () => {
    await coraApi(`/sales/drafts/${draftId}`, { method: "PATCH", body: JSON.stringify({ customerId: value(form, "customerId") || null }) });
    return `/vendas?draft=${draftId}`;
  });
}

export async function completeSale(form: FormData) {
  const draftId = value(form, "draftId");
  return run(`/vendas?draft=${draftId}`, async () => {
    const payments = [
      payment(form, "CASH", "cashAmount", { tenderedAmount: value(form, "cashTendered") || undefined }),
      payment(form, "PIX", "pixAmount", { reference: value(form, "pixReference") || undefined, manuallyConfirmed: form.get("pixConfirmed") === "on" }),
      payment(form, "DEBIT_CARD", "debitAmount", { reference: value(form, "debitReference") || undefined, manuallyConfirmed: form.get("debitConfirmed") === "on" }),
      payment(form, "CREDIT_CARD", "creditAmount", { reference: value(form, "creditReference") || undefined, manuallyConfirmed: form.get("creditConfirmed") === "on" }),
      payment(form, "STORE_CREDIT", "storeCreditAmount", { installments: Number(value(form, "installments") || 1), firstDueDate: value(form, "firstDueDate") || undefined }),
    ].filter(Boolean);
    const sale = await coraApi<{ id: string }>(`/sales/drafts/${draftId}/complete`, { method: "POST", headers: { "Idempotency-Key": randomUUID() }, body: JSON.stringify({ payments }) });
    return `/vendas/${sale.id}?success=${encodeURIComponent("Venda concluída.")}`;
  });
}

export async function cancelSale(form: FormData) {
  const id = value(form, "saleId");
  return run(`/vendas/${id}`, async () => {
    await coraApi(`/sales/${id}/cancel`, { method: "POST", body: JSON.stringify({ reason: value(form, "reason") }) });
    return `/vendas/${id}?success=${encodeURIComponent("Venda cancelada.")}`;
  });
}

const toItem = (item: Draft["items"][number]) => ({ productId: item.productId, presentationId: item.presentationId || undefined, quantity: item.quantity, discount: item.discount, surcharge: item.surcharge });
const payment = (form: FormData, method: string, field: string, extra: object) => { const amount = value(form, field); return amount && Number(amount) > 0 ? { method, amount, ...extra } : null; };
async function run(fallback: string, operation: () => Promise<string>) { let target: string; try { target = await operation(); revalidatePath("/vendas"); } catch (error) { target = `${fallback}${fallback.includes("?") ? "&" : "?"}error=${encodeURIComponent(error instanceof Error ? error.message : "Operação falhou")}`; } redirect(target); }
