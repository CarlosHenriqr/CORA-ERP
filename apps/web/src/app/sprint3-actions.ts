"use server";
import { revalidatePath } from "next/cache";
import { coraApi } from "@/lib/cora-api";

const text = (form: FormData, key: string) =>
  String(form.get(key) ?? "").trim();

export async function createCustomer(form: FormData) {
  await coraApi("/customers", {
    method: "POST",
    body: JSON.stringify({
      name: text(form, "name"),
      document: text(form, "document") || undefined,
      email: text(form, "email") || undefined,
      phone: text(form, "phone") || undefined,
      address: text(form, "address") || undefined,
      creditLimit: Number(text(form, "creditLimit") || 0),
    }),
  });
  revalidatePath("/clientes");
}
export async function createSupplier(form: FormData) {
  const contactName = text(form, "contactName");
  await coraApi("/suppliers", {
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
  });
  revalidatePath("/fornecedores");
}
export async function createUnit(form: FormData) {
  await coraApi("/catalog/units", {
    method: "POST",
    body: JSON.stringify({
      code: text(form, "code"),
      name: text(form, "name"),
      decimals: Number(text(form, "decimals") || 0),
    }),
  });
  revalidatePath("/produtos");
}
export async function createProduct(form: FormData) {
  const type = text(form, "type") || "PRODUCT";
  await coraApi("/catalog/products", {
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
  });
  revalidatePath("/produtos");
}
export async function createLead(form: FormData) {
  await coraApi("/leads", {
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
  });
  revalidatePath("/leads");
}
export async function changeLeadStage(form: FormData) {
  const id = text(form, "id");
  await coraApi(`/leads/${id}/stage`, {
    method: "POST",
    body: JSON.stringify({
      stage: text(form, "stage"),
      lostReason: text(form, "lostReason") || undefined,
    }),
  });
  revalidatePath("/leads");
}
export async function addLeadTask(form: FormData) {
  const id = text(form, "id");
  await coraApi(`/leads/${id}/activities`, {
    method: "POST",
    body: JSON.stringify({
      type: "TASK",
      description: text(form, "description"),
      scheduledAt: text(form, "scheduledAt"),
    }),
  });
  revalidatePath("/leads");
}
export async function convertLead(form: FormData) {
  const id = text(form, "id");
  await coraApi(`/leads/${id}/convert`, { method: "POST", body: "{}" });
  revalidatePath("/leads");
}
export async function toggleRecord(form: FormData) {
  const path = text(form, "path");
  const id = text(form, "id");
  const active = text(form, "active") === "true";
  await coraApi(`${path}/${id}`, {
    method: "PATCH",
    body: JSON.stringify(
      path === "/customers"
        ? { status: active ? "ACTIVE" : "INACTIVE" }
        : { active },
    ),
  });
  revalidatePath(text(form, "returnTo"));
}
