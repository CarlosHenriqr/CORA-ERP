import { ArrowLeft, CalendarDays, CircleAlert, Stethoscope } from "lucide-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { coraApi } from "@/lib/cora-api";
import {
  createClinicAppointmentAction,
  createClinicInsuranceAction,
  createClinicPayoutRuleAction,
  createClinicProfessionalAction,
  createClinicRoomAction,
  updateClinicAppointmentStatusAction,
} from "../clinic-actions";

type Professional = { id: string; name: string; council?: string; specialty?: string };
type Insurance = { id: string; name: string; isDefault: boolean };
type Room = { id: string; name: string };
type Customer = { id: string; name: string };
type Service = { id: string; name: string; salePrice: string };
type PayoutRule = {
  id: string;
  type: "PERCENTAGE" | "FIXED_AMOUNT";
  value: string;
  professional: Professional;
  insurance?: Insurance | null;
};
type Appointment = {
  id: string;
  scheduledStart: string;
  scheduledEnd: string;
  status: string;
  price: string;
  payoutAmount?: string | null;
  payoutStatus: string;
  patient: Customer;
  professional: Professional;
  insurance: Insurance;
  room?: Room | null;
  service: Service;
};
type ClinicOverview = {
  professionals: Professional[];
  insurances: Insurance[];
  rooms: Room[];
  appointments: Appointment[];
  payoutRules: PayoutRule[];
  pendingPayoutConfiguration: number;
};
type Paged<T> = { items: T[] };

export default async function ClinicPage({
  searchParams,
}: {
  searchParams?: { saved?: string };
}) {
  const cookieStore = cookies();
  const permissions = (cookieStore.get("cora_permissions")?.value ?? "").split(",");
  const modules = (cookieStore.get("cora_modules")?.value ?? "").split(",");

  if (!permissions.includes("clinic:read") || !modules.includes("CLINIC")) {
    redirect("/");
  }

  const [overview, customers, services] = await Promise.all([
    coraApi<ClinicOverview>("/clinic"),
    coraApi<Paged<Customer>>("/customers?pageSize=100"),
    coraApi<Paged<Service>>("/catalog/products?type=SERVICE&pageSize=100"),
  ]);
  const canManage = permissions.includes("clinic:manage");
  const canManagePayouts = permissions.includes("payouts:manage");

  return (
    <main className="min-h-screen px-5 py-8">
      <div className="mx-auto max-w-6xl">
        <a className="mb-5 inline-flex items-center gap-2 text-sm text-muted" href="/">
          <ArrowLeft className="h-4 w-4" /> Painel
        </a>

        <div className="mb-6 flex items-start gap-3">
          <div className="rounded bg-primary p-2 text-white">
            <Stethoscope className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold">Pacote clinico</h1>
            <p className="text-sm text-muted">
              Agenda administrativa, profissionais, convenios e repasses. Prontuario clinico fica fora desta etapa.
            </p>
          </div>
        </div>

        {searchParams?.saved ? (
          <p className="mb-4 rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            Alteracao salva.
          </p>
        ) : null}
        {overview.pendingPayoutConfiguration ? (
          <p className="mb-4 flex items-center gap-2 rounded border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            <CircleAlert className="h-4 w-4" />
            {overview.pendingPayoutConfiguration} atendimento(s) realizado(s) com repasse pendente de configuracao.
          </p>
        ) : null}

        <section className="grid gap-4 lg:grid-cols-3">
          <Card title="Profissionais">
            <form action={createClinicProfessionalAction} className="grid gap-2">
              <Input name="name" placeholder="Nome" disabled={!canManage} />
              <Input name="council" placeholder="Conselho/registro" disabled={!canManage} />
              <Input name="specialty" placeholder="Especialidade" disabled={!canManage} />
              <Button disabled={!canManage}>Criar profissional</Button>
            </form>
            <List items={overview.professionals.map((item) => `${item.name}${item.specialty ? ` · ${item.specialty}` : ""}`)} />
          </Card>

          <Card title="Convenios">
            <form action={createClinicInsuranceAction} className="grid gap-2">
              <Input name="name" placeholder="Nome do convenio" disabled={!canManage} />
              <label className="flex items-center gap-2 text-sm">
                <input disabled={!canManage} name="isDefault" type="checkbox" value="true" />
                Definir como padrao
              </label>
              <Button disabled={!canManage}>Criar convenio</Button>
            </form>
            <List items={overview.insurances.map((item) => `${item.name}${item.isDefault ? " · padrao" : ""}`)} />
          </Card>

          <Card title="Salas">
            <form action={createClinicRoomAction} className="grid gap-2">
              <Input name="name" placeholder="Sala" disabled={!canManage} />
              <Button disabled={!canManage}>Criar sala</Button>
            </form>
            <List items={overview.rooms.map((item) => item.name)} />
          </Card>
        </section>

        <section className="mt-4 grid gap-4 lg:grid-cols-[1fr_1fr]">
          <Card title="Novo atendimento">
            <form action={createClinicAppointmentAction} className="grid gap-2">
              <Select name="patientId" items={customers.items} label="Paciente/cliente" disabled={!canManage} />
              <Select name="professionalId" items={overview.professionals} label="Profissional" disabled={!canManage} />
              <Select name="insuranceId" items={overview.insurances} label="Convenio" disabled={!canManage} />
              <Select name="serviceId" items={services.items} label="Servico" disabled={!canManage} />
              <Select name="roomId" items={overview.rooms} label="Sala opcional" disabled={!canManage} optional />
              <Input name="scheduledStart" type="datetime-local" disabled={!canManage} />
              <Input name="scheduledEnd" type="datetime-local" disabled={!canManage} />
              <Input name="price" placeholder="Valor" type="number" step="0.01" disabled={!canManage} />
              <Button disabled={!canManage}>Agendar</Button>
            </form>
          </Card>

          <Card title="Regra de repasse">
            <form action={createClinicPayoutRuleAction} className="grid gap-2">
              <Select name="professionalId" items={overview.professionals} label="Profissional" disabled={!canManagePayouts} />
              <Select name="insuranceId" items={overview.insurances} label="Convenio" disabled={!canManagePayouts} optional optionalLabel="Regra padrao" optionalValue="DEFAULT" />
              <select className="rounded border border-border px-3 py-2 text-sm" disabled={!canManagePayouts} name="type">
                <option value="PERCENTAGE">Percentual</option>
                <option value="FIXED_AMOUNT">Valor fixo</option>
              </select>
              <Input name="value" placeholder="Valor" type="number" step="0.01" disabled={!canManagePayouts} />
              <Button disabled={!canManagePayouts}>Salvar regra</Button>
            </form>
            <List
              items={overview.payoutRules.map(
                (rule) =>
                  `${rule.professional.name} · ${rule.insurance?.name ?? "Padrao"} · ${rule.type === "PERCENTAGE" ? `${rule.value}%` : brl(rule.value)}`,
              )}
            />
          </Card>
        </section>

        <section className="mt-4 rounded border border-border bg-white">
          <div className="flex items-center gap-2 border-b border-border px-4 py-3">
            <CalendarDays className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Agenda e sessoes</h2>
          </div>
          <div className="divide-y divide-border">
            {overview.appointments.length ? overview.appointments.map((item) => (
              <article className="grid gap-3 px-4 py-3 lg:grid-cols-[1fr_auto]" key={item.id}>
                <div>
                  <p className="text-sm font-semibold">
                    {item.patient.name} · {item.service.name}
                  </p>
                  <p className="text-xs text-muted">
                    {formatDate(item.scheduledStart)} - {formatTime(item.scheduledEnd)} · {item.professional.name} · {item.insurance.name}
                    {item.room ? ` · ${item.room.name}` : ""}
                  </p>
                  <p className="mt-1 text-xs">
                    Status: {item.status} · Valor {brl(item.price)} · Repasse {item.payoutStatus}
                    {item.payoutAmount ? ` (${brl(item.payoutAmount)})` : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {["CONFIRMED", "CHECKED_IN", "COMPLETED", "NO_SHOW", "CANCELED"].map((status) => (
                    <form action={updateClinicAppointmentStatusAction} key={status}>
                      <input name="id" type="hidden" value={item.id} />
                      <input name="status" type="hidden" value={status} />
                      <input name="cancelReason" type="hidden" value={status === "CANCELED" ? "Cancelado pela recepcao" : ""} />
                      <button className="rounded border border-border px-2 py-1 text-xs disabled:opacity-50" disabled={!canManage} type="submit">
                        {statusLabel(status)}
                      </button>
                    </form>
                  ))}
                </div>
              </article>
            )) : (
              <p className="px-4 py-6 text-sm text-muted">Nenhum atendimento agendado.</p>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded border border-border bg-white p-4">
      <h2 className="mb-3 font-semibold">{title}</h2>
      {children}
    </section>
  );
}

function Input(props: React.InputHTMLAttributes<HTMLInputElement>) {
  return <input className="rounded border border-border px-3 py-2 text-sm" {...props} />;
}

function Button({ disabled, children }: { disabled: boolean; children: React.ReactNode }) {
  return (
    <button className="rounded bg-primary px-3 py-2 text-sm font-medium text-white disabled:opacity-50" disabled={disabled} type="submit">
      {children}
    </button>
  );
}

function Select({
  name,
  items,
  label,
  disabled,
  optional,
  optionalLabel = "Sem sala",
  optionalValue = "",
}: {
  name: string;
  items: Array<{ id: string; name: string }>;
  label: string;
  disabled: boolean;
  optional?: boolean;
  optionalLabel?: string;
  optionalValue?: string;
}) {
  return (
    <label className="grid gap-1 text-sm">
      <span>{label}</span>
      <select className="rounded border border-border px-3 py-2" disabled={disabled} name={name}>
        {optional ? <option value={optionalValue}>{optionalLabel}</option> : null}
        {items.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
  );
}

function List({ items }: { items: string[] }) {
  return (
    <ul className="mt-3 space-y-1 text-xs text-muted">
      {items.length ? items.map((item) => <li key={item}>• {item}</li>) : <li>Nada cadastrado ainda.</li>}
    </ul>
  );
}

const brl = (value: string) =>
  Number(value).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const formatDate = (value: string) =>
  new Date(value).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const formatTime = (value: string) =>
  new Date(value).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" });
const statusLabel = (status: string) =>
  ({
    CONFIRMED: "Confirmar",
    CHECKED_IN: "Check-in",
    COMPLETED: "Realizado",
    NO_SHOW: "Faltou",
    CANCELED: "Cancelar",
  })[status] ?? status;
