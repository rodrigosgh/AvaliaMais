import type { Metadata } from "next";
import Link from "next/link";
import { NovaLoja, VincularUsuarios } from "@/components/plataforma/FormulariosPlataforma";
import { SeloLoja } from "@/components/plataforma/SeloLoja";
import { exigirSuperadmin } from "@/lib/auth";
import { formatarDataHora, formatarMoeda } from "@/lib/formatar";
import { listarLojas, usuariosSemLoja } from "@/lib/plataforma";

export const metadata: Metadata = { title: "Plataforma · Avalia Mais" };

export default async function PlataformaPage() {
  await exigirSuperadmin();
  const [lojas, semLoja] = await Promise.all([listarLojas(), usuariosSemLoja()]);

  const total = (f: (l: (typeof lojas)[number]) => number) => lojas.reduce((s, l) => s + f(l), 0);
  const indicadores = [
    { rotulo: "Lojas ativas", valor: String(lojas.filter((l) => l.situacao === "ativa").length) },
    { rotulo: "Em teste", valor: String(lojas.filter((l) => l.situacao === "teste").length) },
    { rotulo: "Avaliações (30 dias)", valor: String(total((l) => l.avaliacoes30d)) },
    { rotulo: "Comprado pelas lojas (30 dias)", valor: formatarMoeda(total((l) => l.valorCompras30d)) },
  ];

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Plataforma</h1>
          <p className="mt-1 text-zinc-600 dark:text-zinc-400">
            Visão geral de todas as lojas que usam o Avalia Mais.
          </p>
        </div>
        <Link
          href="/plataforma/catalogo"
          className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Catálogo global →
        </Link>
      </div>

      <dl className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {indicadores.map((i) => (
          <div key={i.rotulo} className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <dt className="text-xs font-medium text-zinc-500">{i.rotulo}</dt>
            <dd className="mt-1 text-2xl font-bold tabular-nums">{i.valor}</dd>
          </div>
        ))}
      </dl>

      {semLoja.length > 0 && (
        <section className="mt-8">
          <h2 className="font-semibold">
            Contas aguardando vínculo{" "}
            <span className="rounded-full bg-amber-400 px-2 py-0.5 text-xs text-zinc-950">{semLoja.length}</span>
          </h2>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Usuários cadastrados que ainda não pertencem a uma loja. Eles não acessam nada até serem vinculados.
          </p>
          <div className="mt-3">
            <VincularUsuarios usuarios={semLoja} lojas={lojas.map((l) => ({ id: l.id, nome: l.nome }))} />
          </div>
        </section>
      )}

      <section className="mt-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-semibold">Lojas ({lojas.length})</h2>
          <NovaLoja />
        </div>
        <ul className="mt-3 grid gap-3 md:grid-cols-2">
          {lojas.map((l) => (
            <li key={l.id}>
              <Link
                href={`/plataforma/lojas/${l.id}`}
                className="block h-full rounded-2xl border border-zinc-200 p-5 hover:border-amber-500 active:bg-zinc-50 dark:border-zinc-800 dark:active:bg-zinc-900"
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-lg font-semibold">{l.nome}</span>
                  <SeloLoja situacao={l.situacao} testeAte={l.testeAte} />
                </div>
                <dl className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <Numero rotulo="Usuários" valor={l.usuarios} />
                  <Numero rotulo="Avaliações 30d" valor={l.avaliacoes30d} />
                  <Numero rotulo="Compras 30d" valor={l.compras30d} />
                </dl>
                <p className="mt-3 text-xs text-zinc-500">
                  {l.ultimaAvaliacao
                    ? `Última avaliação: ${formatarDataHora(l.ultimaAvaliacao)}`
                    : "Nenhuma avaliação ainda"}
                  {l.admins === 0 && <span className="ml-2 font-medium text-red-600">· sem administrador</span>}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function Numero({ rotulo, valor }: { rotulo: string; valor: number }) {
  return (
    <div>
      <dt className="text-xs text-zinc-500">{rotulo}</dt>
      <dd className="font-semibold tabular-nums">{valor}</dd>
    </div>
  );
}
