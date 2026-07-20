"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  user: {
    id: string;
    name: string;
    email: string;
    companyId: string;
    companyName: string;
    permissions: string[];
    modules: string[];
  };
};

export async function loginAction(formData: FormData) {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const response = await fetch(`${getApiUrl()}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ email, password }),
    cache: "no-store"
  });

  if (!response.ok) {
    redirect("/login?error=invalid");
  }

  const session = (await response.json()) as LoginResponse;
  const cookieStore = cookies();

  cookieStore.set("cora_access_token", session.accessToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15
  });
  cookieStore.set("cora_refresh_token", session.refreshToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 30
  });
  cookieStore.set("cora_permissions", session.user.permissions.join(","), {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15
  });
  cookieStore.set("cora_modules", session.user.modules.join(","), {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15
  });
  cookieStore.set("cora_user_name", session.user.name, {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15
  });
  cookieStore.set("cora_company_name", session.user.companyName, {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 15
  });

  redirect("/");
}

function getApiUrl() {
  return (process.env.API_URL ?? "http://localhost:3333/api").replace(/\/$/, "");
}
