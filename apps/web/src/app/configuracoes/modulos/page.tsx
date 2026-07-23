import { ArrowLeft, CheckCircle2, Layers3, SlidersHorizontal } from "lucide-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getApiUrl } from "@/lib/api-url";
import { applyPresetAction, updateModulesAction } from "./actions";

type ModuleOption = {
  key: string;
  label: string;
  type: "boolean" | "text" | "select";
  choices?: string[];
};

type ModuleItem = {
  code: string;
  name: string;
  description: string;
  mandatory: boolean;
  dependencies: string[];
  enabled: boolean;
  configurable?: boolean;
  options?: ModuleOption[];
  config?: Record<string, string | number | boolean>;
  usageCount?: number;
  disableWarning?: string | null;
};

type Preset = {
  code: string;
  name: string;
  description: string;
  modules: string[];
  config: Record<string, Record<string, string | number | boolean>>;
};

type Configuration = {
  enabledModules: string[];
  catalog: ModuleItem[];
  presets: Preset[];
};

export default async function ModulesPage({
  searchParams,
}: {
  searchParams?: { error?: string; saved?: string };
}) {
  const cookieStore = cookies();
  const accessToken = cookieStore.get("cora_access_token")?.value;
  const permissions = (cookieStore.get("cora_permissions")?.value ?? "").split(",");

  if (!accessToken) redirect("/login");
  if (!permissions.includes("modules:read")) redirect("/");

  const response = await fetch(`${getApiUrl()}/modules`, {
    headers: { authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });

  if (response.status === 401) redirect("/login");
  if (!response.ok) throw new Error("Nao foi possivel carregar configuracao de modulos");

  const configuration = (await response.json()) as Configuration;
  const canUpdate = permissions.includes("modules:update");
  const enabledSet = new Set(configuration.enabledModules);

  return (
    <main className="min-h-screen px-5 py-8">
      <div className="mx-auto max-w-6xl">
        <a className="mb-5 inline-flex items-center gap-2 text-sm text-muted" href="/">
          <ArrowLeft className="h-4 w-4" /> Voltar ao painel
        </a>

        <div className="mb-6 flex items-start gap-3">
          <div className="rounded bg-primary p-2 text-white">
            <Layers3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold">Monte seu CORA</h1>
            <p className="text-sm text-muted">
              Escolha segmento, revise modulos e ajuste comportamento por empresa.
            </p>
          </div>
        </div>

        {searchParams?.saved ? (
          <p role="status" className="mb-4 flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4" /> Configuracao salva.
          </p>
        ) : null}
        {searchParams?.error ? (
          <p className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            Configuracao invalida. Verifique dependencias e opcoes dos modulos.
          </p>
        ) : null}

        <section className="mb-6 rounded border border-border bg-white p-4">
          <div className="flex items-center gap-2">
            <SlidersHorizontal className="h-4 w-4 text-primary" />
            <h2 className="font-semibold">Presets por perfil</h2>
          </div>
          <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {configuration.presets.map((preset) => (
              <article className="rounded border border-border p-4" key={preset.code} data-testid="module-preset">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h3 className="text-sm font-semibold">{preset.name}</h3>
                    <p className="mt-1 text-xs text-muted">{preset.description}</p>
                  </div>
                  <form action={applyPresetAction}>
                    <input name="preset" type="hidden" value={preset.code} />
                    <button className="rounded bg-primary px-3 py-2 text-xs font-medium text-white disabled:opacity-50" disabled={!canUpdate} type="submit">
                      Aplicar
                    </button>
                  </form>
                </div>
                <p className="mt-3 text-xs text-muted">Ativa: {preset.modules.join(", ")}</p>
              </article>
            ))}
          </div>
        </section>

        <form action={updateModulesAction}>
          <section className="mb-6 rounded border border-border bg-white p-4">
            <h2 className="font-semibold">Modulos ativos</h2>
            <p className="mt-1 text-sm text-muted">
              Desativar modulo remove menu e bloqueia API, mas preserva dados.
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2">
              {configuration.catalog.map((module) => (
                <label className="flex gap-3 rounded border border-border p-4" key={module.code}>
                  <input
                    className="mt-1 h-4 w-4"
                    defaultChecked={module.enabled}
                    disabled={module.mandatory || !canUpdate}
                    key={`${module.code}-${module.enabled ? "on" : "off"}`}
                    name="module"
                    type="checkbox"
                    value={module.code}
                  />
                  <span>
                    <span className="block text-sm font-semibold">{module.name}</span>
                    <span className="mt-1 block text-xs text-muted">{module.description}</span>
                    {module.dependencies.length ? (
                      <span className="mt-2 block text-xs text-muted">Depende de: {module.dependencies.join(", ")}</span>
                    ) : null}
                    <span className={`mt-2 inline-block rounded border px-2 py-1 text-xs ${enabledSet.has(module.code) ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-border text-muted"}`}>
                      {enabledSet.has(module.code) ? "Ativo" : "Inativo"}
                    </span>
                    {module.mandatory ? <span className="ml-2 text-xs font-medium text-primary">Obrigatorio</span> : null}
                    {module.disableWarning ? (
                      <span className="mt-3 block rounded border border-amber-200 bg-amber-50 p-2 text-xs text-amber-900">
                        {module.disableWarning}
                        <span className="mt-2 flex items-center gap-2">
                          <input
                            disabled={!canUpdate}
                            name="confirmDisable"
                            type="checkbox"
                            value={module.code}
                          />
                          Confirmo que entendi antes de desativar.
                        </span>
                      </span>
                    ) : null}
                  </span>
                </label>
              ))}
            </div>
          </section>

          <section className="rounded border border-border bg-white p-4">
            <h2 className="font-semibold">Configuracao por modulo</h2>
            <p className="mt-1 text-sm text-muted">
              Opcoes salvas em cada empresa. Preset preenche valores iniciais.
            </p>
            <div className="mt-4 grid gap-4 lg:grid-cols-2">
              {configuration.catalog.filter((module) => module.configurable).map((module) => (
                <fieldset className="rounded border border-border p-4" key={module.code} data-testid="module-config">
                  <legend className="px-1 text-sm font-semibold">{module.name}</legend>
                  <div className="mt-3 grid gap-3">
                    {(module.options ?? []).map((option) => (
                      <ConfigField
                        key={option.key}
                        moduleCode={module.code}
                        option={option}
                        value={module.config?.[option.key]}
                        disabled={!canUpdate || !enabledSet.has(module.code)}
                      />
                    ))}
                  </div>
                </fieldset>
              ))}
            </div>
            <button className="mt-5 rounded bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50" disabled={!canUpdate} type="submit">
              Salvar configuracao
            </button>
          </section>
        </form>
      </div>
    </main>
  );
}

function ConfigField({
  moduleCode,
  option,
  value,
  disabled,
}: {
  moduleCode: string;
  option: ModuleOption;
  value: string | number | boolean | undefined;
  disabled: boolean;
}) {
  const name = `config.${moduleCode}.${option.key}`;
  if (option.type === "boolean") {
    const forcedDisabled = moduleCode === "CLINIC" && option.key === "clinicalRecords";
    return (
      <label className="flex items-center justify-between gap-3 rounded border border-border px-3 py-2 text-sm">
        <span>
          {option.label}
          {forcedDisabled ? <span className="ml-2 text-xs text-muted">fora desta etapa</span> : null}
        </span>
        <span>
          <input name={name} type="hidden" value="false" />
          <input defaultChecked={Boolean(value)} disabled={disabled || forcedDisabled} name={name} type="checkbox" value="true" />
        </span>
      </label>
    );
  }
  if (option.type === "select") {
    return (
      <label className="grid gap-1 text-sm">
        <span>{option.label}</span>
        <select className="rounded border border-border px-3 py-2" defaultValue={String(value ?? option.choices?.[0] ?? "")} disabled={disabled} name={name}>
          {(option.choices ?? []).map((choice) => <option key={choice} value={choice}>{choice}</option>)}
        </select>
      </label>
    );
  }
  return (
    <label className="grid gap-1 text-sm">
      <span>{option.label}</span>
      <input className="rounded border border-border px-3 py-2" defaultValue={String(value ?? "")} disabled={disabled} name={name} />
    </label>
  );
}
