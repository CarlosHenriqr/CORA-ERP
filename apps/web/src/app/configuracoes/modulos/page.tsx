import { ArrowLeft, CheckCircle2, Layers3 } from "lucide-react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getApiUrl } from "@/lib/api-url";
import { applyPresetAction, updateModulesAction } from "./actions";

type ModuleItem = {
  code: string;
  name: string;
  description: string;
  mandatory: boolean;
  dependencies: string[];
  enabled: boolean;
};

type Configuration = {
  enabledModules: string[];
  catalog: ModuleItem[];
  presets: { code: string; modules: string[] }[];
};

export default async function ModulesPage({
  searchParams,
}: {
  searchParams?: { error?: string; saved?: string };
}) {
  const cookieStore = cookies();
  const accessToken = cookieStore.get("cora_access_token")?.value;
  const permissions = (cookieStore.get("cora_permissions")?.value ?? "").split(
    ",",
  );

  if (!accessToken) {
    redirect("/login");
  }
  if (!permissions.includes("modules:read")) {
    redirect("/");
  }

  const response = await fetch(`${getApiUrl()}/modules`, {
    headers: { authorization: `Bearer ${accessToken}` },
    cache: "no-store",
  });

  if (response.status === 401) {
    redirect("/login");
  }
  if (!response.ok) {
    throw new Error("Nao foi possivel carregar configuracao de modulos");
  }

  const configuration = (await response.json()) as Configuration;
  const canUpdate = permissions.includes("modules:update");

  return (
    <main className="min-h-screen px-5 py-8">
      <div className="mx-auto max-w-4xl">
        <a
          className="mb-5 inline-flex items-center gap-2 text-sm text-muted"
          href="/"
        >
          <ArrowLeft className="h-4 w-4" /> Voltar ao painel
        </a>

        <div className="mb-6 flex items-start gap-3">
          <div className="rounded bg-primary p-2 text-white">
            <Layers3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-semibold">Modulos da empresa</h1>
            <p className="text-sm text-muted">
              Escolha preset ou personalize. Dados permanecem ao desativar
              modulo.
            </p>
          </div>
        </div>

        {searchParams?.saved ? (
          <p className="mb-4 flex items-center gap-2 rounded border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">
            <CheckCircle2 className="h-4 w-4" /> Configuracao salva.
          </p>
        ) : null}
        {searchParams?.error ? (
          <p className="mb-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
            Configuracao invalida. Verifique dependencias dos modulos.
          </p>
        ) : null}

        <section className="mb-6 rounded border border-border bg-white p-4">
          <h2 className="font-semibold">Presets</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {configuration.presets.map((preset) => (
              <form action={applyPresetAction} key={preset.code}>
                <input name="preset" type="hidden" value={preset.code} />
                <button
                  className="rounded border border-border px-3 py-2 text-sm hover:bg-slate-50 disabled:opacity-50"
                  disabled={!canUpdate}
                  type="submit"
                >
                  {preset.code}
                </button>
              </form>
            ))}
          </div>
        </section>

        <form action={updateModulesAction}>
          <div className="grid gap-3 sm:grid-cols-2">
            {configuration.catalog.map((module) => (
              <label
                className="flex gap-3 rounded border border-border bg-white p-4"
                key={module.code}
              >
                <input
                  className="mt-1 h-4 w-4"
                  defaultChecked={module.enabled}
                  disabled={module.mandatory || !canUpdate}
                  name="module"
                  type="checkbox"
                  value={module.code}
                />
                <span>
                  <span className="block text-sm font-semibold">
                    {module.name}
                  </span>
                  <span className="mt-1 block text-xs text-muted">
                    {module.description}
                  </span>
                  {module.dependencies.length ? (
                    <span className="mt-2 block text-xs text-muted">
                      Depende de: {module.dependencies.join(", ")}
                    </span>
                  ) : null}
                  {module.mandatory ? (
                    <span className="mt-2 block text-xs font-medium text-primary">
                      Nucleo obrigatorio
                    </span>
                  ) : null}
                </span>
              </label>
            ))}
          </div>

          <button
            className="mt-5 rounded bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
            disabled={!canUpdate}
            type="submit"
          >
            Salvar modulos
          </button>
        </form>
      </div>
    </main>
  );
}
