import Link from "next/link";
import { cookies } from "next/headers";
import { ActionNotice, DomainShell, buttonClass, inputClass } from "@/components/domain-shell";
import { coraApi } from "@/lib/cora-api";
import { addSaleItem, addSaleItemByBarcode, completeSale, createSaleDraft, removeSaleItem, selectSaleCustomer } from "../sales-actions";

type Product = { id: string; name: string; type: string; salePrice: string; stockQuantity: string; unitConversions: Array<{ id: string; name: string; salePrice: string; factorToBase: number }> };
type Customer = { id: string; name: string; creditLimit: string; openBalance: string };
type Draft = { id: string; customerId?: string; subtotal: string; discountTotal: string; surchargeTotal: string; total: string; items: Array<{ id: string; productId: string; presentationId?: string; description: string; presentationName?: string; quantity: string; unitPrice: string; discount: string; surcharge: string; total: string }> };
type Sale = { id: string; number?: number; status: string; total: string; createdAt: string; customer?: { name: string }; user: { name: string } };

export default async function SalesPage({ searchParams }: { searchParams: { draft?: string; success?: string; error?: string } }) {
  const [products, customers, history, draft] = await Promise.all([
    coraApi<{ items: Product[] }>("/catalog/products?pageSize=100&active=true"),
    coraApi<{ items: Customer[] }>("/customers?pageSize=100&status=ACTIVE"),
    coraApi<{ items: Sale[] }>("/sales?pageSize=20"),
    searchParams.draft ? coraApi<Draft>(`/sales/drafts/${searchParams.draft}`) : Promise.resolve(null),
  ]);
  const permissions = (cookies().get("cora_permissions")?.value ?? "").split(",");
  const canDiscount = permissions.includes("sales:discount");
  return <DomainShell title="PDV e vendas" description="Carrinho persistente, pagamento misto, comprovante e cancelamento auditável.">
    <ActionNotice success={searchParams.success} error={searchParams.error} />
    {!draft ? <section className="mb-6 rounded border bg-white p-4"><h2 className="font-semibold">Nova venda</h2><form action={createSaleDraft} className="mt-3 flex gap-2"><select name="customerId" className={inputClass}><option value="">Consumidor não identificado</option>{customers.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button className={buttonClass}>Criar carrinho</button></form></section> : <>
      <section className="mb-5 rounded border bg-white p-4"><div className="flex justify-between"><h2 className="font-semibold">Carrinho persistido</h2><span className="text-xs text-muted">{draft.id}</span></div>
        <form action={selectSaleCustomer} className="mt-3 flex gap-2"><input type="hidden" name="draftId" value={draft.id}/><select name="customerId" defaultValue={draft.customerId ?? ""} className={inputClass}><option value="">Consumidor não identificado</option>{customers.items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select><button className={buttonClass}>Definir cliente</button></form>
        <form action={addSaleItemByBarcode} className="mt-3 grid gap-2 md:grid-cols-[1fr_120px_auto]"><input type="hidden" name="draftId" value={draft.id}/><input name="barcode" aria-label="Código de barras" placeholder="Ler código de barras" required className={inputClass}/><input name="quantity" aria-label="Quantidade do código" defaultValue="1" className={inputClass}/><button className={buttonClass}>Adicionar código</button></form>
        <form action={addSaleItem} className="mt-3 grid gap-2 md:grid-cols-5"><input type="hidden" name="draftId" value={draft.id}/><select name="catalogItem" aria-label="Produto ou serviÃ§o" required className={inputClass}><option value="">Produto/serviÃ§o</option>{products.items.flatMap((product) => [<option key={product.id} value={`${product.id}|`}>{product.name} Â· {brl(product.salePrice)}</option>, ...product.unitConversions.map((presentation) => <option key={presentation.id} value={`${product.id}|${presentation.id}`}>{product.name} Â· {presentation.name} Â· {brl(presentation.salePrice)}</option>)])}</select><input name="quantity" aria-label="Quantidade" defaultValue="1" required className={inputClass}/><input name="discount" aria-label="Desconto" placeholder="Desconto" disabled={!canDiscount} className={inputClass}/><input name="surcharge" aria-label="AcrÃ©scimo" placeholder="AcrÃ©scimo" className={inputClass}/><button className={buttonClass}>Adicionar item</button></form>
        <div className="mt-4 divide-y">{draft.items.map((item) => <article key={item.id} data-testid="sale-item" className="flex items-center justify-between py-3 text-sm"><div><b>{item.description}</b>{item.presentationName ? ` Â· ${item.presentationName}` : ""}<p className="text-muted">{decimal(item.quantity)} Ã— {brl(item.unitPrice)} Â· desconto {brl(item.discount)} Â· acrÃ©scimo {brl(item.surcharge)}</p></div><div className="flex items-center gap-3"><b>{brl(item.total)}</b><form action={removeSaleItem}><input type="hidden" name="draftId" value={draft.id}/><input type="hidden" name="itemId" value={item.id}/><button className="text-red-700">Remover</button></form></div></article>)}</div>
        <p className="mt-3 text-right text-lg font-semibold">Total atual: {brl(draft.total)}</p><p className="text-right text-xs text-muted">Preço e estoque serão revalidados ao concluir.</p>
      </section>
      {draft.items.length ? <section className="mb-6 rounded border bg-white p-4"><h2 className="font-semibold">Finalizar venda</h2><form action={completeSale} className="mt-3 grid gap-3"><input type="hidden" name="draftId" value={draft.id}/><div className="grid gap-2 md:grid-cols-2"><Money name="cashAmount" label="Dinheiro aplicado"/><Money name="cashTendered" label="Dinheiro entregue"/><Money name="pixAmount" label="PIX aplicado"/><Confirm name="pixConfirmed" label="PIX confirmado"/><Money name="debitAmount" label="Débito aplicado"/><Confirm name="debitConfirmed" label="Débito confirmado"/><Money name="creditAmount" label="Crédito aplicado"/><Confirm name="creditConfirmed" label="Crédito confirmado"/><Money name="storeCreditAmount" label="Fiado aplicado"/><input name="installments" aria-label="Parcelas" type="number" min="1" max="24" defaultValue="1" className={inputClass}/></div><button className={buttonClass}>Concluir venda</button></form></section> : null}
    </>}
    <section className="rounded border bg-white"><h2 className="border-b p-4 font-semibold">HistÃ³rico</h2>{history.items.length ? history.items.map((sale) => <Link href={`/vendas/${sale.id}`} key={sale.id} className="flex justify-between border-b p-4 text-sm"><span><b>{sale.number ? `Venda ${sale.number}` : "Rascunho"}</b> Â· {sale.customer?.name ?? "Sem cliente"} Â· {sale.user.name}</span><span>{sale.status} Â· {brl(sale.total)}</span></Link>) : <p className="p-6 text-muted">Nenhuma venda.</p>}</section>
  </DomainShell>;
}

function Money({ name, label }: { name: string; label: string }) { return <input name={name} aria-label={label} placeholder={label} inputMode="decimal" className={inputClass}/>; }
function Confirm({ name, label }: { name: string; label: string }) { return <label className="flex items-center gap-2 rounded border px-3 text-sm"><input name={name} type="checkbox"/> {label}</label>; }
const brl = (value: string) => Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const decimal = (value: string) => Number(value).toLocaleString("pt-BR", { maximumFractionDigits: 3 });
