import type { Metadata } from "next";
import Link from "next/link";
import { ListaAvaliacoes } from "@/components/ListaAvaliacoes";
import { ROTULO_SITUACAO } from "@/components/Selos";
import { exigirUsuario } from "@/lib/auth";
import { listarAvaliacoes, POR_PAGINA, SITUACOES, type Situacao } from "@/lib/avaliacoes";

export const metadata: Metadata = { title: "Histórico · Avalia Mais" };

const texto = (v: string | string[] | undefined) => (typeof v === "string" ? v : "");

export default async function HistoricoPage({ searchParams }: PageProps<"/avaliacoes">) {
  const usuario = await exigirUsuario();
  const params = await searchParams;
  const busca = texto(params.busca).slice(0, 60);
  const situacaoParam = texto(params.situacao);
  const situacao = SITUACOES.includes(situacaoParam as Situacao)
    ? (situacaoParam as Situacao)
    : undefined;
  const pagina = Math.min(Math.max(1, Number.parseInt(texto(params.pagina), 10) || 1), 1000);

  const { itens, total } = await listarAvaliacoes(usuario.loja.id, { busca, situacao, pagina });
  const totalPaginas = Math.max(1, Math.ceil(total / POR_PAGINA));

  const link = (p: number) => {
    const q = new URLSearchParams();
    if (busca) q.set("busca", busca);
    if (situacao) q.set("situacao", situacao);
    if (p > 1) q.set("pagina", String(p));
    const s = q.toString();
    return s ? `/avaliacoes?${s}` : "/avaliacoes";
  };

  const admin = usuario.papel === "admin";

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold">Histórico</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        {admin ? "Todas as avaliações da loja." : "As avaliações que você registrou."}
      </p>

      <form className="mt-6 flex flex-col gap-2 sm:flex-row" role="search">
        <input
          type="search"
          name="busca"
          defaultValue={busca}
          maxLength={60}
          placeholder="Buscar por nº, aparelho ou cliente"
          className="min-w-0 flex-1 rounded-xl border border-zinc-300 bg-transparent px-4 py-2.5 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-zinc-700"
        />
        <div className="flex gap-2">
          <select
            name="situacao"
            defaultValue={situacao ?? ""}
            aria-label="Situação"
            className="flex-1 rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 dark:border-zinc-700 dark:bg-zinc-950"
          >
            <option value="">Todas</option>
            {SITUACOES.map((s) => (
              <option key={s} value={s}>
                {ROTULO_SITUACAO[s]}
              </option>
            ))}
          </select>
          <button
            type="submit"
            className="rounded-xl bg-amber-400 px-5 py-2.5 font-semibold text-zinc-950 hover:bg-amber-500"
          >
            Filtrar
          </button>
        </div>
      </form>

      <div className="mt-6">
        {itens.length > 0 ? (
          <ListaAvaliacoes itens={itens} mostrarAtendente={admin} />
        ) : (
          <div className="rounded-2xl border border-dashed border-zinc-300 p-10 text-center dark:border-zinc-700">
            <p className="text-zinc-500">
              {busca || situacao ? "Nenhuma avaliação encontrada." : "Nenhuma avaliação registrada ainda."}
            </p>
            <Link
              href="/avaliacao/nova"
              className="mt-4 inline-block font-semibold text-amber-700 hover:underline dark:text-amber-400"
            >
              Fazer uma avaliação →
            </Link>
          </div>
        )}
      </div>

      {totalPaginas > 1 && (
        <nav className="mt-6 flex items-center justify-between text-sm" aria-label="Paginação">
          {pagina > 1 ? (
            <Link href={link(pagina - 1)} className="rounded-lg px-3 py-2 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900">
              ← Anteriores
            </Link>
          ) : (
            <span />
          )}
          <span className="text-zinc-500">
            Página {pagina} de {totalPaginas} · {total} avaliações
          </span>
          {pagina < totalPaginas ? (
            <Link href={link(pagina + 1)} className="rounded-lg px-3 py-2 font-medium hover:bg-zinc-100 dark:hover:bg-zinc-900">
              Próximas →
            </Link>
          ) : (
            <span />
          )}
        </nav>
      )}
    </main>
  );
}
