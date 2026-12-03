import type { Metadata } from "next";
import Link from "next/link";
import { ListaAvaliacoes } from "@/components/ListaAvaliacoes";
import { exigirUsuario } from "@/lib/auth";
import { listarAvaliacoes } from "@/lib/avaliacoes";

export const metadata: Metadata = { title: "Início · Avalia Mais" };

export default async function Inicio() {
  const usuario = await exigirUsuario();
  const { itens: recentes } = await listarAvaliacoes(usuario.loja.id, { limite: 5 });
  const admin = usuario.papel === "admin";

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">Olá, {usuario.nome}!</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        Avalie o aparelho do cliente e calcule o valor de compra em poucos passos.
      </p>

      <Link
        href="/avaliacao/nova"
        className="mt-6 flex items-center justify-between rounded-2xl bg-amber-400 p-6 text-zinc-950 hover:bg-amber-500 active:bg-amber-600"
      >
        <span>
          <span className="block text-xl font-semibold">Nova avaliação</span>
          <span className="text-sm opacity-90">Modelo → condição → valor de compra</span>
        </span>
        <span aria-hidden className="text-2xl">
          →
        </span>
      </Link>

      <section className="mt-10">
        <div className="flex items-baseline justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            {admin ? "Últimas avaliações da loja" : "Suas últimas avaliações"}
          </h2>
          {recentes.length > 0 && (
            <Link
              href="/avaliacoes"
              className="text-sm font-medium text-amber-700 hover:underline dark:text-amber-400"
            >
              Ver todas
            </Link>
          )}
        </div>
        <div className="mt-3">
          {recentes.length > 0 ? (
            <ListaAvaliacoes itens={recentes} mostrarAtendente={admin} />
          ) : (
            <p className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
              Nenhuma avaliação registrada ainda.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
