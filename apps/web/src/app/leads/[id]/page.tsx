import {
  ActionNotice,
  DomainShell,
  buttonClass,
  inputClass,
} from "@/components/domain-shell";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { coraApi } from "@/lib/cora-api";
import {
  addLeadTask,
  changeLeadStage,
  completeLeadTask,
  convertLead,
  updateLead,
} from "../../sprint3-actions";

type Activity = {
  id: string;
  type: string;
  description: string;
  scheduledAt?: string;
  completedAt?: string;
  createdAt: string;
};
type Lead = {
  id: string;
  name: string;
  companyName?: string;
  email?: string;
  phone?: string;
  source?: string;
  interest?: string;
  notes?: string;
  stage: string;
  lostReason?: string;
  assignedToUserId?: string;
  convertedCustomer?: { id: string; name: string };
  activities: Activity[];
};
type Responsible = { id: string; name: string; email: string };

export default async function LeadDetails({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { success?: string; error?: string };
}) {
  const [lead, responsibles] = await Promise.all([
    coraApi<Lead>(`/leads/${params.id}`),
    coraApi<Responsible[]>("/leads/responsibles"),
  ]);
  return (
    <DomainShell
      title={lead.name}
      description="Detalhes, responsável, histórico e próximas ações do lead."
    >
      <ActionNotice success={searchParams.success} error={searchParams.error} />
      <section className="mb-4 rounded border bg-white p-4">
        <div className="flex justify-between">
          <div>
            <p className="text-sm text-muted">
              Etapa: {lead.stage}
              {lead.lostReason ? ` · Motivo: ${lead.lostReason}` : ""}
            </p>
            <p className="text-sm text-muted">
              {lead.email || lead.phone || "Sem contato"}
            </p>
          </div>
          {lead.convertedCustomer ? (
            <span className="text-sm text-emerald-700">
              Cliente: {lead.convertedCustomer.name}
            </span>
          ) : (
            <form action={convertLead}>
              <input type="hidden" name="id" value={lead.id} />
              <input
                type="hidden"
                name="returnTo"
                value={`/leads/${lead.id}`}
              />
              <ConfirmSubmit
                className="text-primary"
                message="Converter este lead em cliente?"
              >
                Converter em cliente
              </ConfirmSubmit>
            </form>
          )}
        </div>
        <details className="mt-4">
          <summary className="cursor-pointer text-primary">
            Editar lead e responsável
          </summary>
          <form action={updateLead} className="mt-3 grid gap-2 md:grid-cols-2">
            <input type="hidden" name="id" value={lead.id} />
            <input
              required
              name="name"
              defaultValue={lead.name}
              className={inputClass}
            />
            <input
              name="companyName"
              defaultValue={lead.companyName}
              placeholder="Empresa"
              className={inputClass}
            />
            <input
              name="email"
              type="email"
              defaultValue={lead.email}
              placeholder="E-mail"
              className={inputClass}
            />
            <input
              name="phone"
              defaultValue={lead.phone}
              placeholder="Telefone"
              className={inputClass}
            />
            <input
              name="source"
              defaultValue={lead.source}
              placeholder="Origem"
              className={inputClass}
            />
            <input
              name="interest"
              defaultValue={lead.interest}
              placeholder="Interesse"
              className={inputClass}
            />
            <select
              name="assignedToUserId"
              defaultValue={lead.assignedToUserId ?? ""}
              className={inputClass}
            >
              <option value="">Sem responsável</option>
              {responsibles.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.name} — {user.email}
                </option>
              ))}
            </select>
            <textarea
              name="notes"
              defaultValue={lead.notes}
              placeholder="Observações"
              className={inputClass}
            />
            <button className={buttonClass}>Salvar alterações</button>
          </form>
        </details>
      </section>
      <div className="mb-4 grid gap-3 lg:grid-cols-2">
        <form
          action={changeLeadStage}
          className="flex flex-wrap gap-2 rounded border bg-white p-4"
        >
          <input type="hidden" name="id" value={lead.id} />
          <input type="hidden" name="returnTo" value={`/leads/${lead.id}`} />
          <select name="stage" defaultValue={lead.stage} className={inputClass}>
            <option>NEW</option>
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
          <button className={buttonClass}>Alterar etapa</button>
        </form>
        <form
          action={addLeadTask}
          className="flex flex-wrap gap-2 rounded border bg-white p-4"
        >
          <input type="hidden" name="id" value={lead.id} />
          <input type="hidden" name="returnTo" value={`/leads/${lead.id}`} />
          <input
            required
            name="description"
            placeholder="Descrição da tarefa"
            className={inputClass}
          />
          <input
            required
            name="scheduledAt"
            type="datetime-local"
            className={inputClass}
          />
          <button className={buttonClass}>Agendar tarefa</button>
        </form>
      </div>
      <section className="rounded border bg-white">
        <h2 className="border-b p-4 font-semibold">Histórico</h2>
        {lead.activities.length ? (
          lead.activities.map((activity) => (
            <div
              key={activity.id}
              className="flex justify-between border-b p-4 text-sm"
            >
              <div>
                <b>{activity.type}</b>
                <p>{activity.description}</p>
                <p className="text-muted">
                  {new Date(
                    activity.scheduledAt ?? activity.createdAt,
                  ).toLocaleString("pt-BR")}
                </p>
              </div>
              {activity.type === "TASK" && !activity.completedAt ? (
                <form action={completeLeadTask}>
                  <input type="hidden" name="id" value={lead.id} />
                  <input type="hidden" name="activityId" value={activity.id} />
                  <button className="text-emerald-700">Concluir</button>
                </form>
              ) : activity.completedAt ? (
                <span className="text-emerald-700">Concluída</span>
              ) : null}
            </div>
          ))
        ) : (
          <p className="p-8 text-center text-muted">
            Nenhuma atividade registrada.
          </p>
        )}
      </section>
    </DomainShell>
  );
}
