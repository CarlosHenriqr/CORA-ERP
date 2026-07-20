"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

type ModuleResponse = {
  enabledModules: string[];
};

export async function updateModulesAction(formData: FormData) {
  const enabledModules = ["CORE", ...formData.getAll("module").map(String)];
  await sendConfiguration("", "PATCH", { enabledModules });
}

export async function applyPresetAction(formData: FormData) {
  const preset = String(formData.get("preset") ?? "");
  await sendConfiguration("/preset", "POST", { preset });
}

async function sendConfiguration(
  path: string,
  method: "PATCH" | "POST",
  body: Record<string, unknown>
) {
  const cookieStore = cookies();
  const accessToken = cookieStore.get("cora_access_token")?.value;

  if (!accessToken) {
    redirect("/login");
  }

  const response = await fetch(`${getApiUrl()}/modules${path}`, {
    method,
    headers: {
      authorization: `Bearer ${accessToken}`,
      "content-type": "application/json"
    },
    body: JSON.stringify(body),
    cache: "no-store"
  });

  if (!response.ok) {
    redirect("/configuracoes/modulos?error=invalid");
  }

  const configuration = (await response.json()) as ModuleResponse;
  cookieStore.set("cora_modules", configuration.enabledModules.join(","), {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15
  });
  redirect("/configuracoes/modulos?saved=1");
}

function getApiUrl() {
  return (process.env.API_URL ?? "http://localhost:3333/api").replace(/\/$/, "");
}
