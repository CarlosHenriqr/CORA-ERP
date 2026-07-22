import { cookies } from "next/headers";
import { getApiUrl } from "@/lib/api-url";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const token = cookies().get("cora_access_token")?.value;
  if (!token) return new Response("Não autenticado", { status: 401 });
  const response = await fetch(`${getApiUrl()}/finance/attachments/${encodeURIComponent(params.id)}`, { headers: { authorization: `Bearer ${token}` }, cache: "no-store" });
  if (!response.ok) return new Response("Anexo indisponível", { status: response.status });
  return new Response(await response.arrayBuffer(), { headers: { "content-type": response.headers.get("content-type") ?? "application/octet-stream", "content-disposition": response.headers.get("content-disposition") ?? "attachment" } });
}
