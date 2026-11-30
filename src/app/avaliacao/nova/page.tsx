import type { Metadata } from "next";
import { FluxoAvaliacao } from "@/components/FluxoAvaliacao";
import { exigirUsuario, lojaBloqueada } from "@/lib/auth";
import { marcasDoCatalogo, obterCatalogo, obterConfiguracao } from "@/lib/dados";

export const metadata: Metadata = { title: "Nova avaliação · Avalia Mais" };

export default async function NovaAvaliacaoPage() {
  const usuario = await exigirUsuario();
  const bloqueio = lojaBloqueada(usuario.loja);

  if (bloqueio) {
    return (
      <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
        <h1 className="text-2xl font-bold">Nova avaliação</h1>
        <p className="mt-6 rounded-2xl bg-amber-50 p-5 text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
          {bloqueio} O histórico continua disponível para consulta. Para voltar a avaliar, fale
          com o suporte do Avalia Mais.
        </p>
      </main>
    );
  }

  const [modelos, config] = await Promise.all([
    obterCatalogo(usuario.loja.id),
    obterConfiguracao(usuario.loja.id),
  ]);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold">Nova avaliação</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        Selecione o aparelho do cliente e avalie cada item.
      </p>
      <div className="mt-6">
        <FluxoAvaliacao
          modelos={modelos}
          marcas={marcasDoCatalogo(modelos)}
          config={config}
        />
      </div>
    </main>
  );
}
