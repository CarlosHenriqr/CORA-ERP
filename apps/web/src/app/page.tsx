import {
  AlertTriangle,
  BadgeDollarSign,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  LogOut,
  PackageSearch,
  ShieldCheck,
  ShoppingCart,
  Users
} from "lucide-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";

type Todo = {
  id: string | number;
  name: string;
};

type PermissionCode =
  | "company:read"
  | "company:update"
  | "users:invite"
  | "customers:read"
  | "products:read"
  | "inventory:read"
  | "sales:create";

const metrics = [
  { label: "Vendas do dia", value: "R$ 0,00", icon: ShoppingCart },
  { label: "Faturamento do mes", value: "R$ 0,00", icon: BadgeDollarSign },
  { label: "Contas a receber", value: "R$ 0,00", icon: CreditCard },
  { label: "Estoque baixo", value: "0 itens", icon: AlertTriangle }
];

const modules: {
  name: string;
  status: string;
  icon: typeof Building2;
  permission: PermissionCode;
}[] = [
  { name: "Empresa", status: "Sprint 1", icon: Building2, permission: "company:read" },
  {
    name: "Usuarios e permissoes",
    status: "Sprint 1",
    icon: ShieldCheck,
    permission: "users:invite"
  },
  { name: "Clientes", status: "Sprint 2", icon: Users, permission: "customers:read" },
  { name: "Produtos", status: "Sprint 2", icon: PackageSearch, permission: "products:read" },
  { name: "Estoque", status: "Sprint 3", icon: Boxes, permission: "inventory:read" },
  { name: "Vendas", status: "Sprint 4", icon: ClipboardList, permission: "sales:create" }
];

export default async function Home() {
  const cookieStore = cookies();
  const supabase = createClient(cookieStore);
  const { data } = await supabase.from("todos").select("id, name");
  const todos = data as Todo[] | null;
  const permissionsCookie = cookieStore.get("cora_permissions")?.value;

  if (!permissionsCookie) {
    redirect("/login");
  }

  const permissions = parsePermissions(
    permissionsCookie
  );
  const userName = cookieStore.get("cora_user_name")?.value ?? "Usuario";
  const companyName = cookieStore.get("cora_company_name")?.value ?? "Empresa";
  const visibleModules = modules.filter((item) =>
    permissions.includes(item.permission)
  );
  const canCreateSale = permissions.includes("sales:create");

  return (
    <main className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-white px-5 py-6 md:block">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-primary text-sm font-bold text-white">
            C
          </div>
          <div>
            <p className="text-sm font-semibold">Cora Gestao</p>
            <p className="text-xs text-muted">{companyName}</p>
          </div>
        </div>
        <nav className="space-y-1 text-sm">
          {visibleModules.map((item) => (
            <a
              className="flex items-center gap-3 rounded px-3 py-2 text-foreground hover:bg-slate-100"
              href="#"
              key={item.name}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </a>
          ))}
        </nav>
      </aside>

      <section className="md:pl-64">
        <header className="border-b border-border bg-white px-5 py-4">
          <div className="mx-auto flex max-w-6xl items-center justify-between">
            <div>
              <h1 className="text-xl font-semibold">Painel inicial</h1>
              <p className="text-sm text-muted">
                Sessao ativa para {userName}. Permissoes vindas da API.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="rounded bg-primary px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!canCreateSale}
              >
                Nova venda
              </button>
              <form action="/logout" method="post">
                <button
                  aria-label="Sair"
                  className="flex h-9 w-9 items-center justify-center rounded border border-border text-muted hover:bg-slate-100"
                  type="submit"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </form>
            </div>
          </div>
        </header>

        <div className="mx-auto max-w-6xl px-5 py-6">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {metrics.map((metric) => (
              <div className="rounded border border-border bg-white p-4" key={metric.label}>
                <div className="mb-3 flex items-center justify-between">
                  <span className="text-sm text-muted">{metric.label}</span>
                  <metric.icon className="h-4 w-4 text-primary" />
                </div>
                <p className="text-2xl font-semibold">{metric.value}</p>
              </div>
            ))}
          </div>

          <div className="mt-6 grid gap-4 lg:grid-cols-[1.3fr_0.7fr]">
            <section className="rounded border border-border bg-white">
              <div className="border-b border-border px-4 py-3">
                <h2 className="font-semibold">Progresso do MVP</h2>
              </div>
              <div className="divide-y divide-border">
                {modules.map((item) => (
                  <div className="flex items-center justify-between px-4 py-3" key={item.name}>
                    <div className="flex items-center gap-3">
                      <item.icon
                        className={`h-4 w-4 ${
                          permissions.includes(item.permission)
                            ? "text-primary"
                            : "text-muted"
                        }`}
                      />
                      <span
                        className={`text-sm font-medium ${
                          permissions.includes(item.permission)
                            ? "text-foreground"
                            : "text-muted"
                        }`}
                      >
                        {item.name}
                      </span>
                    </div>
                    <span className="rounded border border-border px-2 py-1 text-xs text-muted">
                      {permissions.includes(item.permission)
                        ? item.status
                        : "Sem acesso"}
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded border border-border bg-white p-4">
              <h2 className="font-semibold">Sprint atual</h2>
              <p className="mt-2 text-sm text-muted">
                Sprint 0 fecha base tecnica: monorepo, API, banco, RBAC, tenant e
                documentacao para iniciar autenticacao real na Sprint 1.
              </p>
              <div className="mt-4 h-2 rounded bg-slate-100">
                <div className="h-2 w-full rounded bg-primary" />
              </div>
              <p className="mt-2 text-xs text-muted">Sprint 0 em fechamento</p>
            </section>
          </div>

          {todos && todos.length > 0 ? (
            <section className="mt-6 rounded border border-border bg-white">
              <div className="border-b border-border px-4 py-3">
                <h2 className="font-semibold">Todos Supabase</h2>
              </div>
              <ul className="divide-y divide-border">
                {todos.map((todo) => (
                  <li className="px-4 py-3 text-sm" key={todo.id}>
                    {todo.name}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </section>
    </main>
  );
}

function parsePermissions(value?: string): PermissionCode[] {
  if (!value) {
    return [];
  }

  const availablePermissions = modules.map((item) => item.permission);

  return value
    .split(",")
    .map((permission) => permission.trim())
    .filter((permission): permission is PermissionCode =>
      availablePermissions.includes(permission as PermissionCode)
    );
}
