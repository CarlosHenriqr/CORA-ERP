import Link from "next/link";
import { ReactNode } from "react";

export function DomainShell({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-slate-50 p-5">
      <div className="mx-auto max-w-6xl">
        <Link className="text-sm text-primary" href="/">
          ← Painel
        </Link>
        <div className="my-5">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-sm text-muted">{description}</p>
        </div>
        {children}
      </div>
    </main>
  );
}
export function Search({
  placeholder = "Pesquisar",
}: {
  placeholder?: string;
}) {
  return (
    <form className="mb-4 flex gap-2">
      <input
        className="w-full rounded border border-border bg-white px-3 py-2 text-sm"
        name="search"
        placeholder={placeholder}
      />
      <button className="rounded border border-border bg-white px-4 text-sm">
        Buscar
      </button>
    </form>
  );
}
export const inputClass = "rounded border border-border px-3 py-2 text-sm";
export const buttonClass =
  "rounded bg-primary px-4 py-2 text-sm font-medium text-white";
export function ActionNotice({
  success,
  error,
}: {
  success?: string;
  error?: string;
}) {
  if (!success && !error) return null;
  return (
    <div
      role="status"
      className={`mb-4 rounded border px-4 py-3 text-sm ${error ? "border-red-200 bg-red-50 text-red-800" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}
    >
      {error ?? success}
    </div>
  );
}
export function Pagination({
  page,
  total,
  basePath,
  search,
}: {
  page: number;
  total: number;
  basePath: string;
  search?: string;
}) {
  const pages = Math.max(1, Math.ceil(total / 20));
  const href = (next: number) =>
    `${basePath}?page=${next}${search ? `&search=${encodeURIComponent(search)}` : ""}`;
  return (
    <div className="mt-3 flex justify-between text-sm text-muted">
      <span>
        Página {page} de {pages} · {total} registro(s)
      </span>
      <div className="flex gap-2">
        {page > 1 ? (
          <Link
            className="rounded border bg-white px-3 py-1"
            href={href(page - 1)}
          >
            Anterior
          </Link>
        ) : null}
        {page < pages ? (
          <Link
            className="rounded border bg-white px-3 py-1"
            href={href(page + 1)}
          >
            Próxima
          </Link>
        ) : null}
      </div>
    </div>
  );
}
