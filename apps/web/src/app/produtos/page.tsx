import {
  DomainShell,
  Pagination,
  Search,
  buttonClass,
  inputClass,
} from "@/components/domain-shell";
import { coraApi } from "@/lib/cora-api";
import { createProduct, createUnit, toggleRecord } from "../sprint3-actions";
type Unit = { id: string; code: string; name: string };
type Product = {
  id: string;
  name: string;
  type: string;
  internalCode?: string;
  salePrice: number;
  estimatedMargin?: number;
  active: boolean;
  unitConversions: unknown[];
};
export default async function Products({
  searchParams,
}: {
  searchParams: { search?: string; page?: string };
}) {
  const page = Number(searchParams.page ?? 1);
  const [data, units] = await Promise.all([
    coraApi<{ items: Product[]; total: number }>(
      `/catalog/products?search=${encodeURIComponent(searchParams.search ?? "")}&active=true&page=${page}`,
    ),
    coraApi<Unit[]>("/catalog/units"),
  ]);
  return (
    <DomainShell
      title="Produtos e serviços"
      description="Catálogo, unidades, preços, margem e estoque mínimo."
    >
      <Search />
      <form
        action={createUnit}
        className="mb-3 flex flex-wrap gap-2 rounded border bg-white p-3"
      >
        <input
          required
          name="code"
          placeholder="Unidade (UN)"
          className={inputClass}
        />
        <input
          required
          name="name"
          placeholder="Nome da unidade"
          className={inputClass}
        />
        <input
          name="decimals"
          type="number"
          min="0"
          max="6"
          placeholder="Decimais"
          className={inputClass}
        />
        <button className={buttonClass}>Criar unidade</button>
      </form>
      <form
        action={createProduct}
        className="mb-5 grid gap-2 rounded border bg-white p-4 md:grid-cols-4"
      >
        <input required name="name" placeholder="Nome" className={inputClass} />
        <select name="type" className={inputClass}>
          <option value="PRODUCT">Produto</option>
          <option value="SERVICE">Serviço</option>
        </select>
        <select name="unitId" className={inputClass}>
          <option value="">Unidade base</option>
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.code} - {u.name}
            </option>
          ))}
        </select>
        <input
          name="internalCode"
          placeholder="Código interno"
          className={inputClass}
        />
        <input
          name="barcode"
          placeholder="Código de barras"
          className={inputClass}
        />
        <input
          name="costPrice"
          type="number"
          step=".01"
          placeholder="Custo"
          className={inputClass}
        />
        <input
          name="salePrice"
          type="number"
          step=".01"
          placeholder="Preço"
          className={inputClass}
        />
        <input
          name="minimumStock"
          type="number"
          step=".001"
          placeholder="Estoque mínimo"
          className={inputClass}
        />
        <button className={buttonClass}>Cadastrar item</button>
      </form>
      <section className="rounded border bg-white">
        {data.items.length ? (
          data.items.map((x) => (
            <div
              className="flex justify-between border-b p-4 text-sm"
              key={x.id}
            >
              <div>
                <b>{x.name}</b>
                <p className="text-muted">
                  {x.type === "SERVICE" ? "Serviço" : "Produto"} ·{" "}
                  {x.internalCode || "sem código"} · R${" "}
                  {Number(x.salePrice).toFixed(2)} · margem{" "}
                  {Number(x.estimatedMargin ?? 0).toFixed(1)}% ·{" "}
                  {x.unitConversions.length} apresentação(ões)
                </p>
              </div>
              <form action={toggleRecord}>
                <input type="hidden" name="path" value="/catalog/products" />
                <input type="hidden" name="id" value={x.id} />
                <input type="hidden" name="active" value="false" />
                <input type="hidden" name="returnTo" value="/produtos" />
                <button className="text-red-700">Inativar</button>
              </form>
            </div>
          ))
        ) : (
          <p className="p-8 text-center text-muted">Nenhum item encontrado.</p>
        )}
      </section>
      <Pagination page={page} total={data.total} basePath="/produtos" search={searchParams.search} />
    </DomainShell>
  );
}
