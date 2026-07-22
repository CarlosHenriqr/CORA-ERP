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
  createSupplier,
  toggleRecord,
  updateSupplier,
} from "../sprint3-actions";
type Supplier = {
  id: string;
  name: string;
  document?: string;
  email?: string;
  phone?: string;
  address?: string;
  active: boolean;
  contacts: { name: string }[];
};
export default async function Suppliers({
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
  const data = await coraApi<{ items: Supplier[]; total: number }>(
    `/suppliers?search=${encodeURIComponent(searchParams.search ?? "")}&active=${inactive ? "false" : "true"}&page=${page}`,
  );
  return (
    <DomainShell
      title="Fornecedores"
      description="Fornecedores e contatos comerciais."
    >
      <ActionNotice success={searchParams.success} error={searchParams.error} />
      <div className="mb-4 flex gap-3 text-sm">
        <a
          className={!inactive ? "font-semibold text-primary" : "text-muted"}
          href="/fornecedores"
        >
          Ativos
        </a>
        <a
          className={inactive ? "font-semibold text-primary" : "text-muted"}
          href="/fornecedores?state=inactive"
        >
          Inativos
        </a>
      </div>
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
            <div className="border-b p-4 text-sm" key={x.id}>
              <div className="flex justify-between">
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
                  <input
                    type="hidden"
                    name="active"
                    value={inactive ? "true" : "false"}
                  />
                  <input
                    type="hidden"
                    name="returnTo"
                    value={
                      inactive
                        ? "/fornecedores?state=inactive"
                        : "/fornecedores"
                    }
                  />
                  <ConfirmSubmit
                    className={inactive ? "text-emerald-700" : "text-red-700"}
                    message={`${inactive ? "Reativar" : "Inativar"} este fornecedor?`}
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
                    action={updateSupplier}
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
                    <button className={buttonClass}>Salvar alterações</button>
                  </form>
                </details>
              ) : null}
            </div>
          ))
        ) : (
          <p className="p-8 text-center text-muted">
            Nenhum fornecedor encontrado.
          </p>
        )}
      </section>
      <Pagination
        page={page}
        total={data.total}
        basePath="/fornecedores"
        search={searchParams.search}
      />
    </DomainShell>
  );
}
