import type { Metadata } from "next";
import Link from "next/link";
import { EditorPrecos } from "@/components/admin/EditorPrecos";
import { exigirSuperadmin } from "@/lib/auth";
import { obterCatalogoGlobal } from "@/lib/dados";

export const metadata: Metadata = { title: "Catálogo global · Plataforma · Avalia Mais" };

export default async function CatalogoGlobalPage() {
  await exigirSuperadmin();
  const modelos = await obterCatalogoGlobal();

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <Link href="/plataforma" className="text-sm font-medium text-amber-700 hover:underline dark:text-amber-400">
        ← Plataforma
      </Link>
      <h1 className="mt-3 text-2xl font-bold">Catálogo global</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        {modelos.length} modelos fornecidos a todas as lojas. Cada loja pode ajustar os preços, ocultar
        modelos e cadastrar modelos próprios sem alterar este catálogo.
      </p>
      <div className="mt-6">
        <EditorPrecos modelos={modelos} escopo="plataforma" />
      </div>
    </main>
  );
}
