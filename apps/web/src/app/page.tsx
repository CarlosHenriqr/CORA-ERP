import {
  AlertTriangle,
  BadgeDollarSign,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  PackageSearch,
  ShieldCheck,
  ShoppingCart,
  Users
} from "lucide-react";
import { cookies } from "next/headers";
import { createClient } from "@/utils/supabase/server";

type Todo = {
  id: string | number;
  name: string;
};

const metrics = [
  { label: "Vendas do dia", value: "R$ 0,00", icon: ShoppingCart },
  { label: "Faturamento do mes", value: "R$ 0,00", icon: BadgeDollarSign },
  { label: "Contas a receber", value: "R$ 0,00", icon: CreditCard },
  { label: "Estoque baixo", value: "0 itens", icon: AlertTriangle }
];

const modules = [
  { name: "Empresa", status: "Sprint 1", icon: Building2 },
  { name: "Usuarios e permissoes", status: "Sprint 1", icon: ShieldCheck },
  { name: "Clientes", status: "Sprint 2", icon: Users },
  { name: "Produtos", status: "Sprint 2", icon: PackageSearch },
  { name: "Estoque", status: "Sprint 3", icon: Boxes },
  { name: "Vendas", status: "Sprint 4", icon: ClipboardList }
];

export default async function Home() {
  const cookieStore = cookies();
  const supabase = createClient(cookieStore);
  const { data } = await supabase.from("todos").select("id, name");
  const todos = data as Todo[] | null;

  return (
    <main className="min-h-screen">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-border bg-white px-5 py-6 md:block">
        <div className="mb-8 flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded bg-primary text-sm font-bold text-white">
            C
          </div>
          <div>
            <p className="text-sm font-semibold">Cora Gestao</p>
            <p className="text-xs text-muted">MVP operacional</p>
          </div>
        </div>
        <nav className="space-y-1 text-sm">
          {modules.map((item) => (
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
              <p className="text-sm text-muted">Base do ERP pronta para evoluir por sprint.</p>
            </div>
            <button className="rounded bg-primary px-4 py-2 text-sm font-medium text-white">
              Nova venda
            </button>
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
                      <item.icon className="h-4 w-4 text-primary" />
                      <span className="text-sm font-medium">{item.name}</span>
                    </div>
                    <span className="rounded border border-border px-2 py-1 text-xs text-muted">
                      {item.status}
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
