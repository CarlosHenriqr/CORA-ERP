import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export async function coraApi<T>(path: string, init?: RequestInit): Promise<T> {
  const token = cookies().get("cora_access_token")?.value;
  if (!token) redirect("/login");
  const response = await fetch(
    `${(process.env.API_URL ?? "http://localhost:3333/api").replace(/\/$/, "")}${path}`,
    {
      ...init,
      headers: {
        authorization: `Bearer ${token}`,
        "content-type": "application/json",
        ...init?.headers,
      },
      cache: "no-store",
    },
  );
  if (response.status === 401) redirect("/login");
  if (!response.ok)
    throw new Error((await response.text()) || `API error ${response.status}`);
  return response.json() as Promise<T>;
}
