"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { coraApi } from "@/lib/cora-api";

const text = (form: FormData, key: string) =>
  String(form.get(key) ?? "").trim();

export async function receiveStock(form: FormData) {
  return inventoryAction("Entrada registrada.", () =>
    coraApi("/inventory/movements/inbound", {
      method: "POST",
      body: JSON.stringify({
        productId: text(form, "productId"),
        type: text(form, "type"),
        quantity: Number(text(form, "quantity")),
        reason: text(form, "reason"),
      }),
    }),
  );
}

export async function removeStock(form: FormData) {
  return inventoryAction("Saída registrada.", () =>
    coraApi("/inventory/movements/outbound", {
      method: "POST",
      body: JSON.stringify({
        productId: text(form, "productId"),
        type: text(form, "type"),
        quantity: Number(text(form, "quantity")),
        reason: text(form, "reason"),
      }),
    }),
  );
}

export async function adjustStock(form: FormData) {
  return inventoryAction("Saldo ajustado.", () =>
    coraApi("/inventory/adjustments", {
      method: "POST",
      body: JSON.stringify({
        productId: text(form, "productId"),
        countedQuantity: Number(text(form, "countedQuantity")),
        reason: text(form, "reason"),
      }),
    }),
  );
}

export async function createInventoryCount(form: FormData) {
  return inventoryAction("Contagem registrada.", () =>
    coraApi("/inventory/counts", {
      method: "POST",
      body: JSON.stringify({
        notes: text(form, "notes") || undefined,
        items: [
          {
            productId: text(form, "productId"),
            countedQuantity: Number(text(form, "countedQuantity")),
          },
        ],
      }),
    }),
  );
}

async function inventoryAction(
  success: string,
  operation: () => Promise<unknown>,
) {
  let target: string;
  try {
    await operation();
    revalidatePath("/estoque");
    target = `/estoque?success=${encodeURIComponent(success)}`;
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Não foi possível concluir a operação.";
    target = `/estoque?error=${encodeURIComponent(message)}`;
  }
  redirect(target);
}
