import {
  DomainShell,
  Pagination,
  Search,
  buttonClass,
  inputClass,
} from "@/components/domain-shell";
import { coraApi } from "@/lib/cora-api";
import { createSupplier, toggleRecord } from "../sprint3-actions";
type Supplier = {
  id: string;
  name: string;
  document?: string;
  email?: string;
  phone?: string;
  active: boolean;
  contacts: { name: string }[];
};
export default async function Suppliers({
  searchParams,
}: {
  searchParams: { search?: string; page?: string };
}) {
  const page = Number(searchParams.page ?? 1);
  const data = await coraApi<{ items: Supplier[]; total: number }>(
    `/suppliers?search=${encodeURIComponent(searchParams.search ?? "")}&active=true&page=${page}`,
  );
  return (
    <DomainShell
      title="Fornecedores"
      description="Fornecedores e contatos comerciais."
    >
      <Search />
      <form
        action={createSupplier}
        className="mb-5 grid gap-2 rounded border bg-white p-4 md:grid-cols-3"
      >
        <input
          required
          name="name"
          placeholder="Razão/nome"
          className={inputClass}
        />
        <input name="document" placeholder="CNPJ/CPF" className={inputClass} />
        <input
          name="email"
          type="email"
          placeholder="E-mail"
          className={inputClass}
        />
        <input name="phone" placeholder="Telefone" className={inputClass} />
        <input
          name="contactName"
          placeholder="Nome do contato"
          className={inputClass}
        />
        <input
          name="contactEmail"
          type="email"
          placeholder="E-mail do contato"
          className={inputClass}
        />
        <input
          name="contactPhone"
          placeholder="Telefone do contato"
          className={inputClass}
        />
        <button className={buttonClass}>Cadastrar fornecedor</button>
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
                  {x.document || x.email || "Sem documento"} ·{" "}
                  {x.contacts.length} contato(s)
                </p>
              </div>
              <form action={toggleRecord}>
                <input type="hidden" name="path" value="/suppliers" />
                <input type="hidden" name="id" value={x.id} />
                <input type="hidden" name="active" value="false" />
                <input type="hidden" name="returnTo" value="/fornecedores" />
                <button className="text-red-700">Inativar</button>
              </form>
            </div>
          ))
        ) : (
          <p className="p-8 text-center text-muted">
            Nenhum fornecedor encontrado.
          </p>
        )}
      </section>
      <Pagination page={page} total={data.total} basePath="/fornecedores" search={searchParams.search} />
    </DomainShell>
  );
}
