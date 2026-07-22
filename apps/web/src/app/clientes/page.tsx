import {
  DomainShell,
  ActionNotice,
  Pagination,
  Search,
  buttonClass,
  inputClass,
} from "@/components/domain-shell";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { coraApi } from "@/lib/cora-api";
import {
  createCustomer,
  toggleRecord,
  updateCustomer,
} from "../sprint3-actions";
type Customer = {
  id: string;
  name: string;
  document?: string;
  email?: string;
  phone?: string;
  address?: string;
  creditLimit: number;
  status: "ACTIVE" | "INACTIVE";
};
export default async function Customers({
  searchParams,
}: {
  searchParams: {
    search?: string;
    page?: string;
    state?: "active" | "inactive";
    success?: string;
    error?: string;
  };
}) {
  const page = Number(searchParams.page ?? 1);
  const inactive = searchParams.state === "inactive";
  const data = await coraApi<{ items: Customer[]; total: number }>(
    `/customers?search=${encodeURIComponent(searchParams.search ?? "")}&status=${inactive ? "INACTIVE" : "ACTIVE"}&page=${page}`,
  );
  return (
    <DomainShell
      title="Clientes"
      description="Cadastro, crédito, contatos e ativação."
    >
      <ActionNotice success={searchParams.success} error={searchParams.error} />
      <div className="mb-4 flex gap-3 text-sm">
        <a
          className={!inactive ? "font-semibold text-primary" : "text-muted"}
          href="/clientes"
        >
          Ativos
        </a>
        <a
          className={inactive ? "font-semibold text-primary" : "text-muted"}
          href="/clientes?state=inactive"
        >
          Inativos
        </a>
      </div>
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
              data-testid="customer-record"
              className="border-b p-4 text-sm"
            >
              <div className="flex items-center justify-between">
                <div>
                  <b>{x.name}</b>
                  <p className="text-muted">
                    {x.document || x.email || x.phone || "Sem contato"}
                  </p>
                </div>
                <form action={toggleRecord}>
                  <input type="hidden" name="path" value="/customers" />
                  <input type="hidden" name="id" value={x.id} />
                  <input
                    type="hidden"
                    name="active"
                    value={inactive ? "true" : "false"}
                  />
                  <input
                    type="hidden"
                    name="returnTo"
                    value={inactive ? "/clientes?state=inactive" : "/clientes"}
                  />
                  <ConfirmSubmit
                    className={inactive ? "text-emerald-700" : "text-red-700"}
                    message={`${inactive ? "Reativar" : "Inativar"} este cliente?`}
                  >
                    {inactive ? "Reativar" : "Inativar"}
                  </ConfirmSubmit>
                </form>
              </div>
              {!inactive ? (
                <details className="mt-3">
                  <summary className="cursor-pointer text-primary">
                    Editar
                  </summary>
                  <form
                    action={updateCustomer}
                    className="mt-2 grid gap-2 md:grid-cols-3"
                  >
                    <input type="hidden" name="id" value={x.id} />
                    <input
                      required
                      name="name"
                      defaultValue={x.name}
                      className={inputClass}
                    />
                    <input
                      name="email"
                      type="email"
                      defaultValue={x.email}
                      placeholder="E-mail"
                      className={inputClass}
                    />
                    <input
                      name="phone"
                      defaultValue={x.phone}
                      placeholder="Telefone"
                      className={inputClass}
                    />
                    <input
                      name="address"
                      defaultValue={x.address}
                      placeholder="Endereço"
                      className={inputClass}
                    />
                    <input
                      name="creditLimit"
                      type="number"
                      step=".01"
                      defaultValue={Number(x.creditLimit)}
                      className={inputClass}
                    />
                    <button className={buttonClass}>Salvar alterações</button>
                  </form>
                </details>
              ) : null}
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
