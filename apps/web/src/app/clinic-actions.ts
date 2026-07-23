"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { coraApi } from "@/lib/cora-api";

export async function createClinicProfessionalAction(formData: FormData) {
  await coraApi("/clinic/professionals", {
    method: "POST",
    body: JSON.stringify({
      name: String(formData.get("name") ?? ""),
      council: String(formData.get("council") ?? ""),
      specialty: String(formData.get("specialty") ?? ""),
    }),
  });
  refreshClinic();
}

export async function createClinicInsuranceAction(formData: FormData) {
  await coraApi("/clinic/insurances", {
    method: "POST",
    body: JSON.stringify({
      name: String(formData.get("name") ?? ""),
      isDefault: formData.get("isDefault") === "true",
    }),
  });
  refreshClinic();
}

export async function createClinicRoomAction(formData: FormData) {
  await coraApi("/clinic/rooms", {
    method: "POST",
    body: JSON.stringify({ name: String(formData.get("name") ?? "") }),
  });
  refreshClinic();
}

export async function createClinicPayoutRuleAction(formData: FormData) {
  const insuranceId = String(formData.get("insuranceId") ?? "");
  await coraApi("/clinic/payout-rules", {
    method: "POST",
    body: JSON.stringify({
      professionalId: String(formData.get("professionalId") ?? ""),
      insuranceId: insuranceId === "DEFAULT" ? undefined : insuranceId,
      type: String(formData.get("type") ?? "PERCENTAGE"),
      value: Number(formData.get("value") ?? 0),
    }),
  });
  refreshClinic();
}

export async function createClinicAppointmentAction(formData: FormData) {
  await coraApi("/clinic/appointments", {
    method: "POST",
    body: JSON.stringify({
      patientId: String(formData.get("patientId") ?? ""),
      professionalId: String(formData.get("professionalId") ?? ""),
      roomId: String(formData.get("roomId") ?? "") || undefined,
      insuranceId: String(formData.get("insuranceId") ?? ""),
      serviceId: String(formData.get("serviceId") ?? ""),
      scheduledStart: String(formData.get("scheduledStart") ?? ""),
      scheduledEnd: String(formData.get("scheduledEnd") ?? ""),
      price: Number(formData.get("price") ?? 0),
    }),
  });
  refreshClinic();
}

export async function updateClinicAppointmentStatusAction(formData: FormData) {
  const id = String(formData.get("id") ?? "");
  await coraApi(`/clinic/appointments/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({
      status: String(formData.get("status") ?? ""),
      cancelReason: String(formData.get("cancelReason") ?? "") || undefined,
    }),
  });
  refreshClinic();
}

function refreshClinic(): never {
  revalidatePath("/clinica");
  redirect("/clinica?saved=1");
}
