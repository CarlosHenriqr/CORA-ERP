import { cookies } from "next/headers";
import {
  ActionNotice,
  DomainShell,
  Pagination,
  Search,
  buttonClass,
  inputClass,
} from "@/components/domain-shell";
import { coraApi } from "@/lib/cora-api";
import {
  adjustStock,
  createInventoryCount,
  receiveStock,
  removeStock,
} from "../inventory-actions";

type StockProduct = {
  id: string;
  name: string;
  internalCode?: string;
  stockQuantity: string;
  minimumStock: string;
  active: boolean;
  unitOfMeasure?: { code: string };
};
type Movement = {
  id: string;
  type: string;
  quantity: string;
  balanceBefore: string;
  balanceAfter: string;
  reason?: string;
  origin: string;
  createdAt: string;
  product: { name: string; internalCode?: string };
  user: { name: string };
};
type Alert = Pick<
  StockProduct,
  "id" | "name" | "internalCode" | "stockQuantity" | "minimumStock"
>;
type Reconciliation = {
  reconciled: boolean;
  checked: number;
  mismatches: Array<{
    productId: string;
    name: string;
    projectedBalance: string;
    movementBalance: string;
    difference: string;
  }>;
};

export default async function InventoryPage({
  searchParams,
}: {
  searchParams: {
    search?: string;
    page?: string;
    success?: string;
    error?: string;
  };
}) {
  const page = Number(searchParams.page ?? 1);
  const search = searchParams.search ?? "";
  const permissions = (cookies().get("cora_permissions")?.value ?? "").split(
    ",",
  );
  const canReceive = permissions.includes("stock:receive");
  const canAdjust = permissions.includes("stock:adjust");
  const [products, movements, alerts, reconciliation] = await Promise.all([
    coraApi<{ items: StockProduct[]; total: number }>(
      `/inventory/products?pageSize=100&search=${encodeURIComponent(search)}`,
    ),
    coraApi<{ items: Movement[]; total: number }>(
      `/inventory/movements?page=${page}&search=${encodeURIComponent(search)}`,
    ),
    coraApi<Alert[]>("/inventory/alerts"),
    coraApi<Reconciliation>("/inventory/reconciliation"),
  ]);

  return (
    <DomainShell
      title="Estoque auditável"
      description="Entradas, saídas, ajustes, contagens e histórico imutável."
    >
      <ActionNotice success={searchParams.success} error={searchParams.error} />

      <section className="mb-5 grid gap-3 md:grid-cols-3">
        <Summary label="Produtos controlados" value={products.total} />
        <Summary
          label="Abaixo do mínimo"
          value={alerts.length}
          warning={alerts.length > 0}
        />
        <Summary
          label="Conciliação"
          value={
            reconciliation.reconciled
              ? "OK"
              : `${reconciliation.mismatches.length} divergência(s)`
          }
          warning={!reconciliation.reconciled}
        />
      </section>

      {alerts.length ? (
        <section className="mb-5 rounded border border-amber-200 bg-amber-50 p-4 text-sm">
          <h2 className="font-semibold text-amber-900">
            Alertas de estoque mínimo
          </h2>
          <ul className="mt-2 space-y-1 text-amber-900">
            {alerts.map((item) => (
              <li key={item.id}>
                {item.name}: {decimal(item.stockQuantity)} / mínimo{" "}
                {decimal(item.minimumStock)}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {(canReceive || canAdjust) && products.items.length ? (
        <section className="mb-5 grid gap-4 lg:grid-cols-2">
          {canReceive ? (
            <StockForm
              title="Registrar entrada"
              action={receiveStock}
              products={products.items}
            >
              <select name="type" className={inputClass} required>
                <option value="PURCHASE">Recebimento/compra</option>
                <option value="MANUAL_IN">Entrada manual</option>
              </select>
              <Quantity
                name="quantity"
                label="Quantidade recebida"
                min=".001"
              />
            </StockForm>
          ) : null}

          {canAdjust ? (
            <StockForm
              title="Registrar saída"
              action={removeStock}
              products={products.items}
            >
              <select name="type" className={inputClass} required>
                <option value="MANUAL_OUT">Saída manual</option>
                <option value="LOSS">Perda</option>
                <option value="DAMAGE">Avaria</option>
              </select>
              <Quantity
                name="quantity"
                label="Quantidade retirada"
                min=".001"
              />
            </StockForm>
          ) : null}

          {canAdjust ? (
            <StockForm
              title="Ajustar saldo"
              action={adjustStock}
              products={products.items}
            >
              <Quantity
                name="countedQuantity"
                label="Novo saldo contado"
                min="0"
              />
            </StockForm>
          ) : null}

          {canAdjust ? (
            <StockForm
              title="Contagem de inventário"
              action={createInventoryCount}
              products={products.items}
            >
              <Quantity
                name="countedQuantity"
                label="Quantidade contada"
                min="0"
              />
              <input
                name="notes"
                placeholder="Observação da contagem"
                className={inputClass}
              />
            </StockForm>
          ) : null}
        </section>
      ) : null}

      {!reconciliation.reconciled ? (
        <section className="mb-5 rounded border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <h2 className="font-semibold">Divergências de conciliação</h2>
          {reconciliation.mismatches.map((item) => (
            <p className="mt-1" key={item.productId}>
              {item.name}: saldo {decimal(item.projectedBalance)}, movimentos{" "}
              {decimal(item.movementBalance)}, diferença{" "}
              {decimal(item.difference)}
            </p>
          ))}
        </section>
      ) : null}

      <Search placeholder="Buscar produto no histórico" />
      <section className="rounded border bg-white">
        {movements.items.length ? (
          movements.items.map((movement) => (
            <article className="border-b p-4 text-sm" key={movement.id}>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <b>{movement.product.name}</b>
                  <p className="text-muted">
                    {movementLabel(movement.type)} · {signed(movement.quantity)}{" "}
                    · saldo {decimal(movement.balanceBefore)} para{" "}
                    {decimal(movement.balanceAfter)}
                  </p>
                  <p className="text-muted">
                    {movement.reason || "Sem motivo legado"} ·{" "}
                    {movement.user.name} · origem {movement.origin}
                  </p>
                </div>
                <time className="text-xs text-muted">
                  {new Date(movement.createdAt).toLocaleString("pt-BR")}
                </time>
              </div>
            </article>
          ))
        ) : (
          <p className="p-8 text-center text-muted">
            Nenhuma movimentação encontrada.
          </p>
        )}
      </section>
      <Pagination
        page={page}
        total={movements.total}
        basePath="/estoque"
        search={search}
      />
    </DomainShell>
  );
}

function StockForm({
  title,
  action,
  products,
  children,
}: {
  title: string;
  action: (form: FormData) => Promise<void>;
  products: StockProduct[];
  children: React.ReactNode;
}) {
  return (
    <form action={action} className="grid gap-2 rounded border bg-white p-4">
      <h2 className="font-semibold">{title}</h2>
      <select name="productId" className={inputClass} required>
        <option value="">Selecione o produto</option>
        {products
          .filter((item) => item.active)
          .map((item) => (
            <option key={item.id} value={item.id}>
              {item.name} · saldo {decimal(item.stockQuantity)}
            </option>
          ))}
      </select>
      {children}
      {!title.includes("Contagem") ? (
        <input
          name="reason"
          required
          maxLength={500}
          placeholder="Justificativa obrigatória"
          className={inputClass}
        />
      ) : null}
      <button className={buttonClass}>Confirmar</button>
    </form>
  );
}

function Quantity({
  name,
  label,
  min,
}: {
  name: string;
  label: string;
  min: string;
}) {
  return (
    <input
      name={name}
      type="number"
      step=".001"
      min={min}
      required
      placeholder={label}
      className={inputClass}
    />
  );
}

function Summary({
  label,
  value,
  warning = false,
}: {
  label: string;
  value: string | number;
  warning?: boolean;
}) {
  return (
    <div
      className={`rounded border bg-white p-4 ${warning ? "border-amber-300" : ""}`}
    >
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 text-2xl font-semibold">{value}</p>
    </div>
  );
}

const decimal = (value: string) =>
  Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
const signed = (value: string) =>
  `${Number(value) > 0 ? "+" : ""}${decimal(value)}`;
const movementLabel = (type: string) =>
  ({
    PURCHASE: "Recebimento",
    MANUAL_IN: "Entrada",
    MANUAL_OUT: "Saída",
    ADJUSTMENT: "Ajuste",
    LOSS: "Perda",
    DAMAGE: "Avaria",
    SALE: "Venda",
    REVERSAL: "Estorno",
  })[type] ?? type;
