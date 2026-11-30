import type { Metadata } from "next";
import { EditorPrecos } from "@/components/admin/EditorPrecos";
import { exigirAdmin } from "@/lib/auth";
import { obterCatalogo } from "@/lib/dados";

export const metadata: Metadata = { title: "Modelos e preços · Avalia Mais" };

export default async function PrecosPage() {
  const admin = await exigirAdmin();
  const modelos = await obterCatalogo(admin.loja.id, { incluirInativos: true });

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold">Modelos e preços</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        {modelos.length} modelos cadastrados.
      </p>
      <div className="mt-6">
        <EditorPrecos modelos={modelos} />
      </div>
    </main>
  );
}
