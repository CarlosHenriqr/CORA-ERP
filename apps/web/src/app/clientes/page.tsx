import {
  DomainShell,
  Pagination,
  Search,
  buttonClass,
  inputClass,
} from "@/components/domain-shell";
import { coraApi } from "@/lib/cora-api";
import { createCustomer, toggleRecord } from "../sprint3-actions";
type Customer = {
  id: string;
  name: string;
  document?: string;
  email?: string;
  phone?: string;
  status: "ACTIVE" | "INACTIVE";
};
export default async function Customers({
  searchParams,
}: {
  searchParams: { search?: string; page?: string };
}) {
  const page = Number(searchParams.page ?? 1);
  const data = await coraApi<{ items: Customer[]; total: number }>(
    `/customers?search=${encodeURIComponent(searchParams.search ?? "")}&status=ACTIVE&page=${page}`,
  );
  return (
    <DomainShell
      title="Clientes"
      description="Cadastro, crédito, contatos e ativação."
    >
      <Search placeholder="Nome, documento, e-mail ou telefone" />
      <form
        action={createCustomer}
        className="mb-5 grid gap-2 rounded border border-border bg-white p-4 md:grid-cols-3"
      >
        <input required name="name" placeholder="Nome" className={inputClass} />
        <input name="document" placeholder="CPF/CNPJ" className={inputClass} />
        <input
          name="email"
          type="email"
          placeholder="E-mail"
          className={inputClass}
        />
        <input name="phone" placeholder="Telefone" className={inputClass} />
        <input name="address" placeholder="Endereço" className={inputClass} />
        <input
          name="creditLimit"
          type="number"
          step=".01"
          placeholder="Limite de crédito"
          className={inputClass}
        />
        <button className={buttonClass}>Cadastrar cliente</button>
      </form>
      <section className="rounded border border-border bg-white">
        {data.items.length ? (
          data.items.map((x) => (
            <div
              key={x.id}
              className="flex items-center justify-between border-b p-4 text-sm"
            >
              <div>
                <b>{x.name}</b>
                <p className="text-muted">
                  {x.document || x.email || x.phone || "Sem contato"}
                </p>
              </div>
              <form action={toggleRecord}>
                <input type="hidden" name="path" value="/customers" />
                <input type="hidden" name="id" value={x.id} />
                <input type="hidden" name="active" value="false" />
                <input type="hidden" name="returnTo" value="/clientes" />
                <button className="text-red-700">Inativar</button>
              </form>
            </div>
          ))
        ) : (
          <p className="p-8 text-center text-muted">
            Nenhum cliente encontrado.
          </p>
        )}
      </section>
      <Pagination
        page={page}
        total={data.total}
        basePath="/clientes"
        search={searchParams.search}
      />
    </DomainShell>
  );
}
