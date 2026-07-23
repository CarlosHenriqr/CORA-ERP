import { DomainShell, inputClass, buttonClass } from "@/components/domain-shell";
import { coraApi } from "@/lib/cora-api";

type Dashboard = {
  salesPeriod: string;
  ticketAverage: string;
  grossProfit: string;
  payablesOpen: string;
  receivablesOpen: string;
  overdueReceivables: string;
  overdueReceivablesCount: number;
  lowStockCount: number;
};
type Sale = { id: string; number?: number; total: string; completedAt?: string; customer?: { name: string }; user: { name: string }; payments: Array<{ method: string; amount: string }> };
type SalesReport = { items: Sale[]; totals: { revenue: string; grossProfit: string; ticketAverage: string } };
type LowStock = { items: Array<{ id: string; name: string; internalCode?: string; stockQuantity: string; minimumStock: string }> };
type FinanceReport = {
  payables: Array<{ id: string; description: string; amount: string; paidAmount: string; status: string; dueDate: string }>;
  receivables: Array<{ id: string; description: string; amount: string; receivedAmount: string; status: string; dueDate: string; customer?: { name: string } }>;
  totals: { payablesOpen: string; receivablesOpen: string; overdueReceivables: string; cashIn: string; cashOut: string };
};

export default async function ReportsPage({ searchParams }: { searchParams: { from?: string; to?: string; paymentMethod?: string } }) {
  const query = new URLSearchParams();
  if (searchParams.from) query.set("from", searchParams.from);
  if (searchParams.to) query.set("to", searchParams.to);
  const paymentQuery = new URLSearchParams(query);
  if (searchParams.paymentMethod) paymentQuery.set("paymentMethod", searchParams.paymentMethod);
  const suffix = query.toString();
  const [dashboard, sales, stock, finance] = await Promise.all([
    coraApi<Dashboard>(`/reports/dashboard${suffix ? `?${suffix}` : ""}`),
    coraApi<SalesReport>(`/reports/sales${paymentQuery.toString() ? `?${paymentQuery}` : ""}`),
    coraApi<LowStock>("/reports/inventory/low-stock"),
    coraApi<FinanceReport>(`/reports/finance${suffix ? `?${suffix}` : ""}`),
  ]);
  const cards = [
    ["Vendas no periodo", brl(dashboard.salesPeriod)],
    ["Ticket medio", brl(dashboard.ticketAverage)],
    ["Lucro bruto estimado", brl(dashboard.grossProfit)],
    ["Contas a pagar", brl(dashboard.payablesOpen)],
    ["Contas a receber", brl(dashboard.receivablesOpen)],
    ["Inadimplencia", `${brl(dashboard.overdueReceivables)} (${dashboard.overdueReceivablesCount})`],
    ["Estoque baixo", `${dashboard.lowStockCount} itens`],
  ];

  return (
    <DomainShell title="Relatorios gerenciais" description="Dashboard, vendas, estoque, financeiro e inadimplencia por periodo.">
      <form className="mb-5 grid gap-2 rounded border bg-white p-4 md:grid-cols-[1fr_1fr_1fr_auto]" data-testid="report-filters">
        <input className={inputClass} defaultValue={searchParams.from ?? ""} name="from" type="date" aria-label="Data inicial" />
        <input className={inputClass} defaultValue={searchParams.to ?? ""} name="to" type="date" aria-label="Data final" />
        <select className={inputClass} defaultValue={searchParams.paymentMethod ?? ""} name="paymentMethod" aria-label="Forma de pagamento">
          <option value="">Todas as formas</option>
          <option value="CASH">Dinheiro</option>
          <option value="PIX">PIX</option>
          <option value="DEBIT_CARD">Debito</option>
          <option value="CREDIT_CARD">Credito</option>
          <option value="STORE_CREDIT">Fiado</option>
        </select>
        <button className={buttonClass}>Filtrar</button>
      </form>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(([label, value]) => (
          <article className="rounded border bg-white p-4" key={label} data-testid="report-card">
            <p className="text-sm text-muted">{label}</p>
            <p className="mt-2 text-2xl font-semibold">{value}</p>
          </article>
        ))}
      </section>

      <section className="mt-5 rounded border bg-white">
        <h2 className="border-b p-4 font-semibold">Vendas</h2>
        <div className="grid gap-3 border-b p-4 text-sm md:grid-cols-3">
          <b>Receita: {brl(sales.totals.revenue)}</b>
          <b>Lucro bruto: {brl(sales.totals.grossProfit)}</b>
          <b>Ticket: {brl(sales.totals.ticketAverage)}</b>
        </div>
        {sales.items.length ? sales.items.map((sale) => (
          <article className="flex justify-between border-b p-4 text-sm" key={sale.id} data-testid="report-sale">
            <span><b>{sale.number ? `Venda ${sale.number}` : "Venda"}</b> · {sale.customer?.name ?? "Sem cliente"} · {sale.user.name}</span>
            <span>{sale.payments.map((payment) => payment.method).join(", ")} · {brl(sale.total)}</span>
          </article>
        )) : <p className="p-5 text-sm text-muted">Nenhuma venda no periodo.</p>}
      </section>

      <section className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="rounded border bg-white">
          <h2 className="border-b p-4 font-semibold">Estoque baixo</h2>
          {stock.items.length ? stock.items.map((item) => (
            <article className="flex justify-between border-b p-4 text-sm" key={item.id} data-testid="low-stock-item">
              <span><b>{item.name}</b>{item.internalCode ? ` · ${item.internalCode}` : ""}</span>
              <span>{decimal(item.stockQuantity)} / minimo {decimal(item.minimumStock)}</span>
            </article>
          )) : <p className="p-5 text-sm text-muted">Nenhum produto em estoque baixo.</p>}
        </div>
        <div className="rounded border bg-white">
          <h2 className="border-b p-4 font-semibold">Financeiro</h2>
          <div className="grid gap-2 border-b p-4 text-sm">
            <span>Caixa entrada: <b>{brl(finance.totals.cashIn)}</b></span>
            <span>Caixa saida: <b>{brl(finance.totals.cashOut)}</b></span>
            <span>Aberto a pagar: <b>{brl(finance.totals.payablesOpen)}</b></span>
            <span>Aberto a receber: <b>{brl(finance.totals.receivablesOpen)}</b></span>
          </div>
          {finance.receivables.filter((item) => item.status === "OVERDUE").length ? finance.receivables.filter((item) => item.status === "OVERDUE").map((item) => (
            <article className="border-b p-4 text-sm" key={item.id} data-testid="overdue-receivable">
              <b>{item.description}</b> · {item.customer?.name ?? "Sem cliente"} · {brl(Number(item.amount) - Number(item.receivedAmount))}
            </article>
          )) : <p className="p-5 text-sm text-muted">Nenhuma inadimplencia no periodo.</p>}
        </div>
      </section>
    </DomainShell>
  );
}

const brl = (value: string | number) => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const decimal = (value: string) => Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
