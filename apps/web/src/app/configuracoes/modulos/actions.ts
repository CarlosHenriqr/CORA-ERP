"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getApiUrl } from "@/lib/api-url";
import { useSecureCookies } from "@/lib/cookie-security";

type ModuleResponse = {
  enabledModules: string[];
};

export async function updateModulesAction(formData: FormData) {
  const enabledModules = ["CORE", ...formData.getAll("module").map(String)];
  const disableConfirmations = formData.getAll("confirmDisable").map(String);
  const moduleConfigs: Record<string, Record<string, string | boolean>> = {};
  formData.forEach((raw, key) => {
    if (!key.startsWith("config.")) return;
    const [, moduleCode, optionKey] = key.split(".");
    if (!moduleCode || !optionKey || !enabledModules.includes(moduleCode)) return;
    moduleConfigs[moduleCode] ??= {};
    const value = String(raw);
    moduleConfigs[moduleCode][optionKey] = value === "true" ? true : value === "false" ? false : value;
  });
  await sendConfiguration("", "PATCH", {
    enabledModules,
    moduleConfigs,
    disableConfirmations,
  });
}

export async function applyPresetAction(formData: FormData) {
  const preset = String(formData.get("preset") ?? "");
  await sendConfiguration("/preset", "POST", { preset });
}

async function sendConfiguration(
  path: string,
  method: "PATCH" | "POST",
  body: Record<string, unknown>,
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
      "content-type": "application/json",
    },
    body: JSON.stringify(body),
    cache: "no-store",
  });

  if (!response.ok) {
    redirect("/configuracoes/modulos?error=invalid");
  }

  const configuration = (await response.json()) as ModuleResponse;
  cookieStore.set("cora_modules", configuration.enabledModules.join(","), {
    sameSite: "lax",
    secure: useSecureCookies(),
    path: "/",
    maxAge: 60 * 15,
  });
  redirect("/configuracoes/modulos?saved=1");
}
