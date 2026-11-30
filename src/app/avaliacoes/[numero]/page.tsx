import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BotoesSituacao } from "@/components/BotoesSituacao";
import { ResultadoAvaliacao } from "@/components/ResultadoAvaliacao";
import { SeloSituacao } from "@/components/Selos";
import { exigirUsuario } from "@/lib/auth";
import { formatarTelefone } from "@/lib/avaliacao/cliente";
import { ROTULO_NOTA } from "@/lib/avaliacao/tipos";
import { obterAvaliacao } from "@/lib/avaliacoes";
import { formatarDataHora, formatarNumeroAvaliacao } from "@/lib/formatar";

export async function generateMetadata({
  params,
}: PageProps<"/avaliacoes/[numero]">): Promise<Metadata> {
  const { numero } = await params;
  return { title: `Avaliação #${numero} · Avalia Mais` };
}

export default async function DetalheAvaliacaoPage({ params }: PageProps<"/avaliacoes/[numero]">) {
  const usuario = await exigirUsuario();
  const { numero: bruto } = await params;
  if (!/^\d{1,9}$/.test(bruto)) notFound();

  // O banco só retorna a avaliação se o usuário tiver permissão para vê-la.
  const a = await obterAvaliacao(usuario.loja.id, Number(bruto));
  if (!a) notFound();

  const config = a.configuracao;

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <Link
        href="/avaliacoes"
        className="text-sm font-medium text-amber-700 hover:underline dark:text-amber-400"
      >
        ← Histórico
      </Link>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <span className="font-mono text-sm text-zinc-500">{formatarNumeroAvaliacao(a.numero)}</span>
        <SeloSituacao situacao={a.situacao} />
      </div>
      <h1 className="mt-1 text-2xl font-bold">{a.aparelho}</h1>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        {formatarDataHora(a.criadoEm)} · avaliado por {a.atendenteNome}
      </p>

      {a.status !== "bloqueada" && (
        <>
          <Link
            href={`/avaliacoes/${a.numero}/proposta`}
            className="mt-6 flex items-center justify-between gap-3 rounded-2xl bg-amber-400 p-5 font-semibold text-zinc-950 hover:bg-amber-500 active:bg-amber-600"
          >
            <span>
              <span className="block">Proposta para o cliente</span>
              <span className="text-sm font-normal opacity-80">Imprimir, baixar PDF ou compartilhar</span>
            </span>
            <span aria-hidden className="text-2xl">
              →
            </span>
          </Link>
          <div className="mt-3 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
            <BotoesSituacao numero={a.numero} situacao={a.situacao} />
          </div>
        </>
      )}

      {(a.clienteNome || a.clienteTelefone || a.imei || a.observacoes) && (
        <section className="mt-6 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="font-semibold">Cliente e aparelho</h2>
          <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
            {a.clienteNome && <Dado rotulo="Nome" valor={a.clienteNome} />}
            {a.clienteTelefone && <Dado rotulo="Telefone" valor={formatarTelefone(a.clienteTelefone)} />}
            {a.imei && <Dado rotulo="IMEI" valor={a.imei} mono />}
            {a.observacoes && <Dado rotulo="Observações" valor={a.observacoes} largo />}
          </dl>
        </section>
      )}

      <div className="mt-6">
        <ResultadoAvaliacao
          resultado={a.resultado}
          regras={config?.regras ?? { margemLucro: 0, custoFixo: 0, depreciacaoMaxima: 100, arredondamento: 1, ofertaMinima: 0 }}
        />
      </div>

      {config && (
        <section className="mt-6 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
          <h2 className="font-semibold">Condição informada</h2>
          <ul className="mt-3 divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
            {config.aspectos.map((aspecto) => {
              const nota = a.respostas.notas[aspecto.id];
              return (
                <li key={aspecto.id} className="flex justify-between gap-4 py-2">
                  <span>{aspecto.nome}</span>
                  <span className="text-right text-zinc-600 dark:text-zinc-400">
                    {nota ? `${nota} · ${ROTULO_NOTA[nota]}` : "—"}
                  </span>
                </li>
              );
            })}
            {config.verificacoes.map((v) => {
              const r = a.respostas.verificacoes[v.id];
              return (
                <li key={v.id} className="flex justify-between gap-4 py-2">
                  <span>{v.pergunta}</span>
                  <span className={r === v.respostaProblema ? "font-medium text-red-600" : "text-zinc-600 dark:text-zinc-400"}>
                    {r === undefined ? "—" : r ? "Sim" : "Não"}
                  </span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-zinc-500">
            Valores calculados com a configuração vigente no momento da avaliação.
          </p>
        </section>
      )}

      {usuario.papel !== "admin" && (
        <p className="mt-6 text-center text-xs text-zinc-500">
          O valor registrado não pode ser alterado.
        </p>
      )}
    </main>
  );
}

function Dado({ rotulo, valor, mono, largo }: { rotulo: string; valor: string; mono?: boolean; largo?: boolean }) {
  return (
    <div className={largo ? "sm:col-span-2" : ""}>
      <dt className="text-zinc-500">{rotulo}</dt>
      <dd className={`mt-0.5 break-words ${mono ? "font-mono" : ""}`}>{valor}</dd>
    </div>
  );
}
