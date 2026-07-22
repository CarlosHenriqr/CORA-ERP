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
  addLeadTask,
  changeLeadStage,
  convertLead,
  createLead,
} from "../sprint3-actions";
type Lead = {
  id: string;
  name: string;
  companyName?: string;
  stage: string;
  estimatedValue?: number;
  convertedCustomer?: { name: string };
  activities: { scheduledAt?: string }[];
};
type Dashboard = {
  overdueTasks: number;
  totalEstimatedValue: number;
  byStage: { stage: string; _count: number }[];
};
export default async function Leads({
  searchParams,
}: {
  searchParams: {
    search?: string;
    stage?: string;
    overdue?: string;
    page?: string;
    success?: string;
    error?: string;
  };
}) {
  const page = Number(searchParams.page ?? 1);
  const query = new URLSearchParams({ search: searchParams.search ?? "" });
  query.set("page", String(page));
  if (searchParams.stage) query.set("stage", searchParams.stage);
  if (searchParams.overdue) query.set("overdue", "true");
  const [data, dash] = await Promise.all([
    coraApi<{ items: Lead[]; total: number }>(`/leads?${query}`),
    coraApi<Dashboard>("/leads/dashboard"),
  ]);
  return (
    <DomainShell
      title="Leads e funil"
      description="Oportunidades, tarefas, próximo contato e conversão auditada."
    >
      <ActionNotice success={searchParams.success} error={searchParams.error} />
      <div className="mb-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded border bg-white p-3">
          Pipeline: R$ {Number(dash.totalEstimatedValue).toFixed(2)}
        </div>
        <a className="rounded border bg-white p-3" href="/leads?overdue=1">
          Tarefas vencidas: {dash.overdueTasks}
        </a>
        <div className="rounded border bg-white p-3">
          Etapas ativas: {dash.byStage.length}
        </div>
      </div>
      <Search placeholder="Lead, empresa, e-mail ou telefone" />
      <form
        action={createLead}
        className="mb-5 grid gap-2 rounded border bg-white p-4 md:grid-cols-4"
      >
        <input required name="name" placeholder="Nome" className={inputClass} />
        <input
          name="companyName"
          placeholder="Empresa"
          className={inputClass}
        />
        <input
          name="email"
          type="email"
          placeholder="E-mail"
          className={inputClass}
        />
        <input name="phone" placeholder="Telefone" className={inputClass} />
        <input
          name="source"
          placeholder="Origem/campanha"
          className={inputClass}
        />
        <input name="interest" placeholder="Interesse" className={inputClass} />
        <input
          name="estimatedValue"
          type="number"
          step=".01"
          placeholder="Valor estimado"
          className={inputClass}
        />
        <input
          name="nextContactAt"
          type="datetime-local"
          className={inputClass}
        />
        <button className={buttonClass}>Cadastrar lead</button>
      </form>
      <section className="space-y-3">
        {data.items.length ? (
          data.items.map((x) => (
            <article key={x.id} className="rounded border bg-white p-4 text-sm">
              <div className="flex justify-between">
                <div>
                  <b>{x.name}</b>
                  <p className="text-muted">
                    {x.companyName || "Pessoa física"} · {x.stage} · R${" "}
                    {Number(x.estimatedValue ?? 0).toFixed(2)}
                  </p>
                </div>
                {x.convertedCustomer ? (
                  <span>Cliente: {x.convertedCustomer.name}</span>
                ) : (
                  <form action={convertLead}>
                    <input type="hidden" name="id" value={x.id} />
                    <ConfirmSubmit
                      className="text-primary"
                      message="Converter este lead em cliente?"
                    >
                      Converter
                    </ConfirmSubmit>
                  </form>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <form action={changeLeadStage} className="flex gap-2">
                  <input type="hidden" name="id" value={x.id} />
                  <select name="stage" className={inputClass}>
                    <option>CONTACTED</option>
                    <option>QUALIFIED</option>
                    <option>PROPOSAL</option>
                    <option>WON</option>
                    <option>LOST</option>
                  </select>
                  <input
                    name="lostReason"
                    placeholder="Motivo se perdido"
                    className={inputClass}
                  />
                  <button className="rounded border px-3">Alterar etapa</button>
                </form>
                <form action={addLeadTask} className="flex gap-2">
                  <input type="hidden" name="id" value={x.id} />
                  <input
                    required
                    name="description"
                    placeholder="Nova tarefa"
                    className={inputClass}
                  />
                  <input
                    required
                    name="scheduledAt"
                    type="datetime-local"
                    className={inputClass}
                  />
                  <button className="rounded border px-3">Agendar</button>
                </form>
              </div>
              <a
                className="mt-3 inline-block text-primary"
                href={`/leads/${x.id}`}
              >
                Ver detalhes e histórico
              </a>
            </article>
          ))
        ) : (
          <p className="rounded border bg-white p-8 text-center text-muted">
            Nenhum lead encontrado.
          </p>
        )}
      </section>
      <Pagination
        page={page}
        total={data.total}
        basePath="/leads"
        search={searchParams.search}
      />
    </DomainShell>
  );
}
