import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { sair } from "@/app/acoes";
import { obterUsuario, temSessao } from "@/lib/auth";
import { FormularioLogin } from "./FormularioLogin";

export const metadata: Metadata = { title: "Entrar · Avalia Mais" };

export default async function LoginPage() {
  if (await obterUsuario()) redirect("/inicio");
  // Sessão válida mas sem perfil acessível: avisa em vez de redirecionar.
  const semPerfil = await temSessao();

  return (
    <main className="flex flex-1 items-center justify-center px-4 py-16">
      <div className="w-full max-w-sm">
        <h1 className="text-center text-3xl font-bold tracking-tight">
          Avalia <span className="text-amber-500">Mais</span>
        </h1>

        {semPerfil ? (
          <div className="mt-8 space-y-4 text-center">
            <p className="rounded-lg bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
              Sua conta está conectada, mas ainda não foi vinculada a uma loja.
              Peça ao administrador da sua loja ou ao suporte do Avalia Mais para liberar o acesso.
            </p>
            <form action={sair}>
              <button
                type="submit"
                className="w-full rounded-xl border border-zinc-300 py-3 font-semibold hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
              >
                Sair
              </button>
            </form>
          </div>
        ) : (
          <>
            <p className="mt-2 text-center text-zinc-600 dark:text-zinc-400">
              Entre com a sua conta da loja.
            </p>
            <FormularioLogin />
          </>
        )}
      </div>
    </main>
  );
}
