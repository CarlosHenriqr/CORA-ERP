import {
  AlertTriangle,
  BadgeDollarSign,
  Boxes,
  Building2,
  ClipboardList,
  CreditCard,
  BarChart3,
  CalendarDays,
  LogOut,
  PackageSearch,
  Settings,
  ShieldCheck,
  ShoppingCart,
  UserRoundSearch,
  Users,
  Truck,
} from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { coraApi } from "@/lib/cora-api";

type Todo = {
  id: string | number;
  name: string;
};

type PermissionCode =
  | "company:read"
  | "company:update"
  | "modules:read"
  | "modules:update"
  | "leads:read"
  | "users:invite"
  | "customers:read"
  | "suppliers:read"
  | "products:read"
  | "stock:read"
  | "sales:create"
  | "finance:read"
  | "reports:read"
  | "clinic:read";

type ModuleCode =
  | "CORE"
  | "CUSTOMERS"
  | "CRM"
  | "SUPPLIERS"
  | "CATALOG"
  | "INVENTORY"
  | "SALES"
  | "FINANCE"
  | "REPORTS"
  | "ADEGA"
  | "CLINIC";

type Dashboard = {
  salesToday: string;
  revenueMonth: string;
  ticketAverage: string;
  grossProfit: string;
  payablesOpen: string;
  receivablesOpen: string;
  overdueReceivables: string;
  overdueReceivablesCount: number;
  lowStockCount: number;
};

const modules: {
  name: string;
  status: string;
  icon: typeof Building2;
  permission: PermissionCode;
  moduleCode: ModuleCode;
  href: string;
}[] = [
  {
    name: "Empresa",
    status: "Sprint 1",
    icon: Building2,
    permission: "company:read",
    moduleCode: "CORE",
    href: "#",
  },
  {
    name: "Usuarios e permissoes",
    status: "Sprint 1",
    icon: ShieldCheck,
    permission: "users:invite",
    moduleCode: "CORE",
    href: "#",
  },
  {
    name: "Clientes",
    status: "Sprint 3",
    icon: Users,
    permission: "customers:read",
    moduleCode: "CUSTOMERS",
    href: "/clientes",
  },
  {
    name: "Leads",
    status: "Sprint 3",
    icon: UserRoundSearch,
    permission: "leads:read",
    moduleCode: "CRM",
    href: "/leads",
  },
  {
    name: "Fornecedores",
    status: "Sprint 3",
    icon: Truck,
    permission: "suppliers:read",
    moduleCode: "SUPPLIERS",
    href: "/fornecedores",
  },
  {
    name: "Produtos",
    status: "Sprint 3",
    icon: PackageSearch,
    permission: "products:read",
    moduleCode: "CATALOG",
    href: "/produtos",
  },
  {
    name: "Estoque",
    status: "Sprint 4",
    icon: Boxes,
    permission: "stock:read",
    moduleCode: "INVENTORY",
    href: "/estoque",
  },
  {
    name: "Vendas",
    status: "Sprint 5",
    icon: ClipboardList,
    permission: "sales:create",
    moduleCode: "SALES",
    href: "/vendas",
  },
  {
    name: "Financeiro",
    status: "Sprint 6",
    icon: CreditCard,
    permission: "finance:read",
    moduleCode: "FINANCE",
    href: "/financeiro",
  },
  {
    name: "Relatorios",
    status: "Sprint 7",
    icon: BarChart3,
    permission: "reports:read",
    moduleCode: "REPORTS",
    href: "/relatorios",
  },
  {
    name: "Clinica",
    status: "Pos-MVP",
    icon: CalendarDays,
    permission: "clinic:read",
    moduleCode: "CLINIC",
    href: "/clinica",
  },
];

export default async function Home() {
  const cookieStore = cookies();
  const supabase = createClient(cookieStore);
  const { data } = await supabase.from("todos").select("id, name");
  const todos = data as Todo[] | null;
  const permissionsCookie = cookieStore.get("cora_permissions")?.value;
  const modulesCookie = cookieStore.get("cora_modules")?.value;

  if (!permissionsCookie || !modulesCookie) {
    redirect("/login");
  }

  const permissions = parsePermissions(permissionsCookie);
  const activeModules = parseModules(modulesCookie);
  const userName = cookieStore.get("cora_user_name")?.value ?? "Usuario";
  const companyName = cookieStore.get("cora_company_name")?.value ?? "Empresa";
  const visibleModules = modules.filter(
    (item) =>
      permissions.includes(item.permission) &&
      activeModules.includes(item.moduleCode),
  );
  const canCreateSale =
    permissions.includes("sales:create") && activeModules.includes("SALES");
  const canSeeReports =
    permissions.includes("reports:read") && activeModules.includes("REPORTS");
  const dashboard = canSeeReports
    ? await coraApi<Dashboard>("/reports/dashboard")
    : null;
  const metrics = dashboard
    ? [
        { label: "Vendas do dia", value: brl(dashboard.salesToday), icon: ShoppingCart },
        { label: "Faturamento do mes", value: brl(dashboard.revenueMonth), icon: BadgeDollarSign },
        { label: "Ticket medio", value: brl(dashboard.ticketAverage), icon: CreditCard },
        { label: "Lucro bruto estimado", value: brl(dashboard.grossProfit), icon: BarChart3 },
        { label: "Contas a pagar", value: brl(dashboard.payablesOpen), icon: ClipboardList },
        { label: "Contas a receber", value: brl(dashboard.receivablesOpen), icon: CreditCard },
        { label: "Inadimplencia", value: `${brl(dashboard.overdueReceivables)} (${dashboard.overdueReceivablesCount})`, icon: AlertTriangle },
        { label: "Estoque baixo", value: `${dashboard.lowStockCount} itens`, icon: AlertTriangle },
      ]
    : [
        { label: "Vendas do dia", value: "Sem acesso", icon: ShoppingCart },
        { label: "Faturamento do mes", value: "Sem acesso", icon: BadgeDollarSign },
        { label: "Contas a receber", value: "Sem acesso", icon: CreditCard },
        { label: "Estoque baixo", value: "Sem acesso", icon: AlertTriangle },
      ];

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
              href={item.href}
              key={item.name}
            >
              <item.icon className="h-4 w-4" />
              {item.name}
            </a>
          ))}
          {permissions.includes("modules:read") ? (
            <a
              className="flex items-center gap-3 rounded px-3 py-2 text-foreground hover:bg-slate-100"
              href="/configuracoes/modulos"
            >
              <Settings className="h-4 w-4" />
              Configurar modulos
            </a>
          ) : null}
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
              {canCreateSale ? (
                <Link className="rounded bg-primary px-4 py-2 text-sm font-medium text-white" href="/vendas">
                  Nova venda
                </Link>
              ) : null}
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
              <div
                className="rounded border border-border bg-white p-4"
                key={metric.label}
              >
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
                  <div
                    className="flex items-center justify-between px-4 py-3"
                    key={item.name}
                  >
                    <div className="flex items-center gap-3">
                      <item.icon
                        className={`h-4 w-4 ${
                          permissions.includes(item.permission) &&
                          activeModules.includes(item.moduleCode)
                            ? "text-primary"
                            : "text-muted"
                        }`}
                      />
                      <span
                        className={`text-sm font-medium ${
                          permissions.includes(item.permission) &&
                          activeModules.includes(item.moduleCode)
                            ? "text-foreground"
                            : "text-muted"
                        }`}
                      >
                        {item.name}
                      </span>
                    </div>
                    <span className="rounded border border-border px-2 py-1 text-xs text-muted">
                      {!activeModules.includes(item.moduleCode)
                        ? "Desativado"
                        : permissions.includes(item.permission)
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
                Sprint 7: dashboard, relatorios e preparacao do MVP.
              </p>
              <div className="mt-4 h-2 rounded bg-slate-100">
                <div className="h-2 w-full rounded bg-primary" />
              </div>
              <p className="mt-2 text-xs text-muted">MVP em lapidacao final</p>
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

const brl = (value: string) =>
  Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

function parsePermissions(value?: string): PermissionCode[] {
  if (!value) {
    return [];
  }

  const availablePermissions: PermissionCode[] = [
    ...modules.map((item) => item.permission),
    "company:update",
    "modules:read",
    "modules:update",
  ];

  return value
    .split(",")
    .map((permission) => permission.trim())
    .filter((permission): permission is PermissionCode =>
      availablePermissions.includes(permission as PermissionCode),
    );
}

function parseModules(value?: string): ModuleCode[] {
  const available: ModuleCode[] = [
    "CORE",
    "CUSTOMERS",
    "CRM",
    "SUPPLIERS",
    "CATALOG",
    "INVENTORY",
    "SALES",
    "FINANCE",
    "REPORTS",
    "ADEGA",
    "CLINIC",
  ];

  return (value ?? "")
    .split(",")
    .map((module) => module.trim())
    .filter((module): module is ModuleCode =>
      available.includes(module as ModuleCode),
    );
}
