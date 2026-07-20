import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function POST() {
  const cookieStore = cookies();
  const refreshToken = cookieStore.get("cora_refresh_token")?.value;

  if (refreshToken) {
    await fetch(`${getApiUrl()}/auth/logout`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ refreshToken }),
      cache: "no-store"
    }).catch(() => undefined);
  }

  const response = NextResponse.redirect(new URL("/login", getAppUrl()), {
    status: 303
  });

  for (const name of [
    "cora_access_token",
    "cora_refresh_token",
    "cora_permissions",
    "cora_modules",
    "cora_user_name",
    "cora_company_name"
  ]) {
    response.cookies.set(name, "", { path: "/", maxAge: 0 });
  }

  return response;
}

function getApiUrl() {
  return (process.env.API_URL ?? "http://localhost:3333/api").replace(/\/$/, "");
}

function getAppUrl() {
  return process.env.APP_URL ?? "http://localhost:3000";
}
