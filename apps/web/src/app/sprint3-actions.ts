"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { coraApi } from "@/lib/cora-api";

const text = (form: FormData, key: string) =>
  String(form.get(key) ?? "").trim();

export async function createCustomer(form: FormData) {
  return actionResult("/clientes", "Cliente salvo.", () =>
    coraApi("/customers", {
      method: "POST",
      body: JSON.stringify({
        name: text(form, "name"),
        document: text(form, "document") || undefined,
        email: text(form, "email") || undefined,
        phone: text(form, "phone") || undefined,
        address: text(form, "address") || undefined,
        creditLimit: Number(text(form, "creditLimit") || 0),
      }),
    }),
  );
}

export async function updateCustomer(form: FormData) {
  const id = text(form, "id");
  return actionResult("/clientes", "Cliente atualizado.", () =>
    coraApi(`/customers/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        name: text(form, "name"),
        email: text(form, "email") || null,
        phone: text(form, "phone") || null,
        address: text(form, "address") || null,
        creditLimit: Number(text(form, "creditLimit") || 0),
      }),
    }),
  );
}

export async function createSupplier(form: FormData) {
  const contactName = text(form, "contactName");
  return actionResult("/fornecedores", "Fornecedor salvo.", () =>
    coraApi("/suppliers", {
      method: "POST",
      body: JSON.stringify({
        name: text(form, "name"),
        document: text(form, "document") || undefined,
        email: text(form, "email") || undefined,
        phone: text(form, "phone") || undefined,
        contacts: contactName
          ? [
              {
                name: contactName,
                email: text(form, "contactEmail") || undefined,
                phone: text(form, "contactPhone") || undefined,
              },
            ]
          : [],
      }),
    }),
  );
}

export async function updateSupplier(form: FormData) {
  const id = text(form, "id");
  return actionResult("/fornecedores", "Fornecedor atualizado.", () =>
    coraApi(`/suppliers/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        name: text(form, "name"),
        email: text(form, "email") || null,
        phone: text(form, "phone") || null,
        address: text(form, "address") || null,
      }),
    }),
  );
}

export async function createUnit(form: FormData) {
  return actionResult("/produtos", "Unidade salva.", () =>
    coraApi("/catalog/units", {
      method: "POST",
      body: JSON.stringify({
        code: text(form, "code"),
        name: text(form, "name"),
        decimals: Number(text(form, "decimals") || 0),
      }),
    }),
  );
}

export async function createProduct(form: FormData) {
  const type = text(form, "type") || "PRODUCT";
  return actionResult("/produtos", "Item salvo.", () =>
    coraApi("/catalog/products", {
      method: "POST",
      body: JSON.stringify({
        name: text(form, "name"),
        type,
        unitId: type === "PRODUCT" ? text(form, "unitId") : undefined,
        internalCode: text(form, "internalCode") || undefined,
        barcode: text(form, "barcode") || undefined,
        costPrice: Number(text(form, "costPrice") || 0),
        salePrice: Number(text(form, "salePrice") || 0),
        minimumStock: Number(text(form, "minimumStock") || 0),
      }),
    }),
  );
}

export async function updateProduct(form: FormData) {
  const id = text(form, "id");
  return actionResult("/produtos", "Item atualizado.", () =>
    coraApi(`/catalog/products/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        name: text(form, "name"),
        internalCode: text(form, "internalCode") || null,
        costPrice: Number(text(form, "costPrice") || 0),
        salePrice: Number(text(form, "salePrice") || 0),
        minimumStock: Number(text(form, "minimumStock") || 0),
      }),
    }),
  );
}

export async function createLead(form: FormData) {
  return actionResult("/leads", "Lead salvo.", () =>
    coraApi("/leads", {
      method: "POST",
      body: JSON.stringify({
        name: text(form, "name"),
        companyName: text(form, "companyName") || undefined,
        email: text(form, "email") || undefined,
        phone: text(form, "phone") || undefined,
        source: text(form, "source") || undefined,
        interest: text(form, "interest") || undefined,
        estimatedValue: Number(text(form, "estimatedValue") || 0),
        nextContactAt: text(form, "nextContactAt") || undefined,
      }),
    }),
  );
}

export async function updateLead(form: FormData) {
  const id = text(form, "id");
  return actionResult(`/leads/${id}`, "Lead atualizado.", () =>
    coraApi(`/leads/${id}`, {
      method: "PATCH",
      body: JSON.stringify({
        name: text(form, "name"),
        companyName: text(form, "companyName") || null,
        email: text(form, "email") || null,
        phone: text(form, "phone") || null,
        source: text(form, "source") || null,
        interest: text(form, "interest") || null,
        assignedToUserId: text(form, "assignedToUserId") || null,
        notes: text(form, "notes") || null,
      }),
    }),
  );
}

export async function changeLeadStage(form: FormData) {
  const id = text(form, "id");
  return actionResult(
    text(form, "returnTo") || "/leads",
    "Etapa atualizada.",
    () =>
      coraApi(`/leads/${id}/stage`, {
        method: "POST",
        body: JSON.stringify({
          stage: text(form, "stage"),
          lostReason: text(form, "lostReason") || undefined,
        }),
      }),
  );
}

export async function addLeadTask(form: FormData) {
  const id = text(form, "id");
  return actionResult(
    text(form, "returnTo") || "/leads",
    "Tarefa agendada.",
    () =>
      coraApi(`/leads/${id}/activities`, {
        method: "POST",
        body: JSON.stringify({
          type: "TASK",
          description: text(form, "description"),
          scheduledAt: text(form, "scheduledAt"),
        }),
      }),
  );
}

export async function completeLeadTask(form: FormData) {
  const id = text(form, "id");
  const activityId = text(form, "activityId");
  return actionResult(`/leads/${id}`, "Tarefa concluída.", () =>
    coraApi(`/leads/${id}/activities/${activityId}/complete`, {
      method: "PATCH",
      body: "{}",
    }),
  );
}

export async function convertLead(form: FormData) {
  const id = text(form, "id");
  return actionResult(
    text(form, "returnTo") || "/leads",
    "Lead convertido em cliente.",
    () => coraApi(`/leads/${id}/convert`, { method: "POST", body: "{}" }),
  );
}

export async function toggleRecord(form: FormData) {
  const path = text(form, "path");
  const id = text(form, "id");
  const active = text(form, "active") === "true";
  const returnTo = text(form, "returnTo");
  return actionResult(
    returnTo,
    active ? "Cadastro reativado." : "Cadastro inativado.",
    () =>
      coraApi(`${path}/${id}`, {
        method: "PATCH",
        body: JSON.stringify(
          path === "/customers"
            ? { status: active ? "ACTIVE" : "INACTIVE" }
            : { active },
        ),
      }),
  );
}

async function actionResult(
  returnTo: string,
  success: string,
  operation: () => Promise<unknown>,
) {
  let target: string;
  try {
    await operation();
    revalidatePath(returnTo.split("?")[0] ?? returnTo);
    target = withMessage(returnTo, "success", success);
  } catch (error) {
    target = withMessage(
      returnTo,
      "error",
      error instanceof Error
        ? error.message
        : "Não foi possível concluir a operação.",
    );
  }
  redirect(target);
}

function withMessage(path: string, key: "success" | "error", message: string) {
  return `${path}${path.includes("?") ? "&" : "?"}${key}=${encodeURIComponent(message)}`;
}
