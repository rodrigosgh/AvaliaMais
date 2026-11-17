import type { Metadata } from "next";
import { FluxoAvaliacao } from "@/components/FluxoAvaliacao";
import { MARCAS, MODELOS } from "@/lib/catalogo/modelos";

export const metadata: Metadata = { title: "Nova avaliação · Avalia Mais" };

export default function NovaAvaliacaoPage() {
  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold">Nova avaliação</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        Selecione o modelo e o armazenamento do aparelho do cliente.
      </p>
      <div className="mt-6">
        <FluxoAvaliacao modelos={MODELOS} marcas={MARCAS} />
      </div>
    </main>
  );
}
