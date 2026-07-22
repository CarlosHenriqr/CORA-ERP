"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { coraApi } from "@/lib/cora-api";
import { getApiUrl } from "@/lib/api-url";
import { cookies } from "next/headers";

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const call = (path: string, body?: object) => coraApi(path, { method: "POST", body: body ? JSON.stringify(body) : undefined });

export async function createFinanceCategory(form: FormData) {
  return action("Categoria criada.", () => call("/finance/categories", { name: text(form, "name"), type: text(form, "type") }));
}
export async function createPayable(form: FormData) {
  return action("Conta criada.", () => call("/finance/payables", { description: text(form, "description"), amount: money(form, "amount"), dueDate: new Date(text(form, "dueDate") + "T12:00:00").toISOString(), categoryId: text(form, "categoryId") || undefined, supplierId: text(form, "supplierId") || undefined, recurrence: text(form, "recurrence") || undefined, recurrenceCount: text(form, "recurrenceCount") ? Number(text(form, "recurrenceCount")) : undefined, notes: text(form, "notes") || undefined }));
}
export async function settlePayable(form: FormData) {
  return action("Pagamento registrado.", () => call(`/finance/payables/${text(form, "id")}/payments`, { amount: money(form, "amount"), method: text(form, "method") }));
}
export async function settleReceivable(form: FormData) {
  return action("Recebimento registrado.", () => call(`/finance/receivables/${text(form, "id")}/receipts`, { amount: money(form, "amount"), method: text(form, "method") }));
}
export async function cancelPayable(form: FormData) {
  return action("Conta cancelada.", () => call(`/finance/payables/${text(form, "id")}/cancel`, { reason: text(form, "reason") }));
}
export async function uploadFinancialAttachment(form: FormData) {
  return action("Comprovante anexado.", async () => {
    const file = form.get("file");
    if (!(file instanceof File) || !file.size) throw new Error("Selecione um arquivo.");
    const payload = new FormData(); payload.set("file", file);
    const response = await fetch(`${getApiUrl()}/finance/${text(form, "kind")}/${text(form, "id")}/attachments`, { method: "POST", headers: { authorization: `Bearer ${cookies().get("cora_access_token")?.value ?? ""}` }, body: payload });
    if (!response.ok) { const body = await response.json().catch(() => ({})) as { message?: string | string[] }; throw new Error(Array.isArray(body.message) ? body.message.join("; ") : body.message ?? "Falha no anexo."); }
  });
}
export async function openCashRegister(form: FormData) {
  return action("Caixa aberto.", () => call("/finance/cash-registers/open", { openingBalance: money(form, "openingBalance") }));
}
export async function createCashMovement(form: FormData) {
  return action("Movimento registrado.", () => call(`/finance/cash-registers/${text(form, "id")}/movements`, { type: text(form, "type"), amount: money(form, "amount"), method: text(form, "method") || undefined, description: text(form, "description") }));
}
export async function reconcileCashRegister(form: FormData) {
  return action("Caixa conciliado.", () => call(`/finance/cash-registers/${text(form, "id")}/reconcile`));
}
export async function closeCashRegister(form: FormData) {
  return action("Caixa fechado.", () => call(`/finance/cash-registers/${text(form, "id")}/close`, { closingBalance: money(form, "closingBalance") }));
}

function money(form: FormData, key: string) {
  const value = text(form, key).replace(/\./g, "").replace(",", ".");
  return Number(value || 0).toFixed(2);
}
async function action(success: string, operation: () => Promise<unknown>) {
  let target: string;
  try { await operation(); revalidatePath("/financeiro"); target = `/financeiro?success=${encodeURIComponent(success)}`; }
  catch (error) { target = `/financeiro?error=${encodeURIComponent(error instanceof Error ? error.message : "Operação não concluída.")}`; }
  redirect(target);
}
