import { NextRequest, NextResponse } from "next/server";
import { getApiUrl } from "@/lib/api-url";
import { useSecureCookies } from "@/lib/cookie-security";

type LoginResponse = {
  accessToken: string;
  refreshToken: string;
  user: {
    name: string;
    companyName: string;
    permissions: string[];
    modules: string[];
  };
};

export async function POST(request: NextRequest) {
  const form = await request.formData();
  const response = await fetch(`${getApiUrl()}/auth/login`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      email: String(form.get("email") ?? ""),
      password: String(form.get("password") ?? ""),
    }),
    cache: "no-store",
  });
  if (!response.ok)
    return NextResponse.redirect(
      new URL("/login?error=invalid", request.url),
      303,
    );
  const session = (await response.json()) as LoginResponse;
  const result = NextResponse.redirect(new URL("/", request.url), 303);
  const common = {
    sameSite: "lax" as const,
    secure: useSecureCookies(),
    path: "/",
  };
  result.cookies.set("cora_access_token", session.accessToken, {
    ...common,
    httpOnly: true,
    maxAge: 60 * 15,
  });
  result.cookies.set("cora_refresh_token", session.refreshToken, {
    ...common,
    httpOnly: true,
    maxAge: 60 * 60 * 24 * 30,
  });
  result.cookies.set("cora_permissions", session.user.permissions.join(","), {
    ...common,
    maxAge: 60 * 15,
  });
  result.cookies.set("cora_modules", session.user.modules.join(","), {
    ...common,
    maxAge: 60 * 15,
  });
  result.cookies.set("cora_user_name", session.user.name, {
    ...common,
    maxAge: 60 * 15,
  });
  result.cookies.set("cora_company_name", session.user.companyName, {
    ...common,
    maxAge: 60 * 15,
  });
  return result;
}
