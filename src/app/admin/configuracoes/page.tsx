import type { Metadata } from "next";
import { EditorConfiguracao } from "@/components/admin/EditorConfiguracao";
import { exigirAdmin } from "@/lib/auth";
import { obterConfiguracao } from "@/lib/dados";

export const metadata: Metadata = { title: "Depreciações · Avalia Mais" };

export default async function ConfiguracoesPage() {
  const admin = await exigirAdmin();
  const config = await obterConfiguracao(admin.loja.id);

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold">Depreciações e regras de preço</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        As alterações valem para as próximas avaliações.
      </p>
      <div className="mt-6">
        <EditorConfiguracao inicial={config} />
      </div>
    </main>
  );
}
