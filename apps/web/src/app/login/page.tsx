import { AlertCircle, LogIn } from "lucide-react";
import { loginAction } from "./actions";

type LoginPageProps = {
  searchParams?: {
    error?: string;
  };
};

export default function LoginPage({ searchParams }: LoginPageProps) {
  const hasError = searchParams?.error === "invalid";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-100 px-4">
      <section className="w-full max-w-sm rounded border border-border bg-white p-6">
        <div className="mb-6">
          <div className="mb-3 flex h-10 w-10 items-center justify-center rounded bg-primary text-sm font-bold text-white">
            C
          </div>
          <h1 className="text-xl font-semibold">Entrar no Cora Gestao</h1>
          <p className="mt-1 text-sm text-muted">
            Use o acesso criado no seed ou pela API.
          </p>
        </div>

        {hasError ? (
          <div className="mb-4 flex gap-2 rounded border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            E-mail ou senha invalidos.
          </div>
        ) : null}

        <form action={loginAction} className="space-y-4">
          <label className="block text-sm">
            <span className="mb-1 block font-medium">E-mail</span>
            <input
              autoComplete="email"
              className="w-full rounded border border-border px-3 py-2 outline-none focus:border-primary"
              defaultValue="admin@coragestao.local"
              name="email"
              required
              type="email"
            />
          </label>

          <label className="block text-sm">
            <span className="mb-1 block font-medium">Senha</span>
            <input
              autoComplete="current-password"
              className="w-full rounded border border-border px-3 py-2 outline-none focus:border-primary"
              defaultValue="Cora@12345"
              minLength={8}
              name="password"
              required
              type="password"
            />
          </label>

          <button className="flex w-full items-center justify-center gap-2 rounded bg-primary px-4 py-2 text-sm font-medium text-white">
            <LogIn className="h-4 w-4" />
            Entrar
          </button>
        </form>
      </section>
    </main>
  );
}
