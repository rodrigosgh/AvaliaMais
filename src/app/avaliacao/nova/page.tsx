import type { Metadata } from "next";
import { FluxoAvaliacao } from "@/components/FluxoAvaliacao";
import { exigirUsuario } from "@/lib/auth";
import { marcasDoCatalogo, obterCatalogo, obterConfiguracao } from "@/lib/dados";

export const metadata: Metadata = { title: "Nova avaliação · Avalia Mais" };

export default async function NovaAvaliacaoPage() {
  await exigirUsuario();
  const [modelos, config] = await Promise.all([obterCatalogo(), obterConfiguracao()]);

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
