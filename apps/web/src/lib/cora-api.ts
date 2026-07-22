import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getApiUrl } from "./api-url";

export async function coraApi<T>(path: string, init?: RequestInit): Promise<T> {
  const token = cookies().get("cora_access_token")?.value;
  if (!token) redirect("/login");
  const response = await fetch(`${getApiUrl()}${path}`, {
    ...init,
    headers: {
      authorization: `Bearer ${token}`,
      "content-type": "application/json",
      ...init?.headers,
    },
    cache: "no-store",
  });
  if (response.status === 401) redirect("/login");
  if (!response.ok) {
    const raw = await response.text();
    let message = raw || `Erro da API (${response.status})`;
    try {
      const body = JSON.parse(raw) as { message?: string | string[] };
      message = Array.isArray(body.message)
        ? body.message.join("; ")
        : (body.message ?? message);
    } catch {}
    throw new Error(message);
  }
  return response.json() as Promise<T>;
}
