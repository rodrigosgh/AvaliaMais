import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BarraProposta } from "@/components/BarraProposta";
import { exigirUsuario } from "@/lib/auth";
import { obterAvaliacao } from "@/lib/avaliacoes";
import { obterConfiguracao } from "@/lib/dados";
import { montarProposta } from "@/lib/proposta";

export async function generateMetadata({
  params,
}: PageProps<"/avaliacoes/[numero]/proposta">): Promise<Metadata> {
  const { numero } = await params;
  // Vira o nome sugerido ao "Salvar como PDF" na impressão.
  return { title: `proposta-${numero.padStart(5, "0")}` };
}

export default async function PropostaPage({ params }: PageProps<"/avaliacoes/[numero]/proposta">) {
  const usuario = await exigirUsuario();
  const { numero } = await params;
  if (!/^\d{1,9}$/.test(numero)) notFound();

  const [avaliacao, config] = await Promise.all([
    obterAvaliacao(usuario.loja.id, Number(numero)),
    obterConfiguracao(usuario.loja.id),
  ]);
  if (!avaliacao) notFound();
  const p = montarProposta(avaliacao, config.loja);

  return (
    <main className="mx-auto w-full max-w-[52rem] flex-1 px-4 py-6 print:max-w-none print:p-0">
      <BarraProposta numero={avaliacao.numero} nomeArquivo={p.nomeArquivo} />

      {/* "Folha" sempre clara, como no papel, independentemente do tema. */}
      <article className="mt-4 rounded-2xl bg-white p-6 text-zinc-900 shadow-sm ring-1 ring-zinc-200 sm:p-10 print:mt-0 print:rounded-none print:p-0 print:shadow-none print:ring-0">
        <header className="flex flex-col gap-4 border-b-4 border-amber-400 pb-4 sm:flex-row sm:justify-between">
          <div>
            <h1 className="text-xl font-bold">{p.loja.nome}</h1>
            <div className="mt-1 space-y-0.5 text-sm text-zinc-500">
              {p.loja.cnpj && <p>CNPJ {p.loja.cnpj}</p>}
              {p.loja.endereco && <p>{p.loja.endereco}</p>}
              {p.loja.telefone && <p>{p.loja.telefone}</p>}
            </div>
          </div>
          <div className="sm:text-right">
            <p className="text-sm font-bold tracking-widest">PROPOSTA DE COMPRA</p>
            <p className="text-lg font-bold">{p.numero}</p>
            <p className="text-sm text-zinc-500">Emitida em {p.emitidaEm}</p>
            {!p.bloqueada && <p className="text-sm text-zinc-500">Válida até {p.validaAte}</p>}
          </div>
        </header>

        <section className="mt-6 grid gap-6 sm:grid-cols-2">
          <div>
            <h2 className="text-xs font-bold tracking-widest text-zinc-500">CLIENTE</h2>
            <p className="mt-1 font-semibold">{p.clienteNome ?? "Não informado"}</p>
            {p.clienteTelefone && <p className="text-sm text-zinc-500">{p.clienteTelefone}</p>}
          </div>
          <div>
            <h2 className="text-xs font-bold tracking-widest text-zinc-500">APARELHO</h2>
            <p className="mt-1 font-semibold">{p.aparelho}</p>
            {p.imei && <p className="font-mono text-sm text-zinc-500">IMEI {p.imei}</p>}
          </div>
        </section>

        <section className="mt-6">
          <h2 className="text-xs font-bold tracking-widest text-zinc-500">CONDIÇÃO AVALIADA</h2>
          <ul className="mt-2 divide-y divide-zinc-200 text-sm">
            {p.condicao.map((c) => (
              <li key={c.item} className="grid gap-x-4 py-2 sm:grid-cols-[2fr_1fr_2fr]">
                <span>{c.item}</span>
                <span className={`font-semibold ${c.alerta ? "text-red-700" : ""}`}>{c.avaliacao}</span>
                <span className="text-zinc-500">{c.detalhe}</span>
              </li>
            ))}
          </ul>
        </section>

        {p.bloqueada ? (
          <section className="mt-6 rounded-xl bg-red-50 p-5 text-red-900">
            <p className="font-semibold">Não é possível realizar a compra deste aparelho.</p>
            {p.motivos.map((m) => (
              <p key={m} className="text-sm">
                {m}
              </p>
            ))}
          </section>
        ) : (
          <section className="mt-6 flex flex-wrap items-center justify-between gap-2 border-l-4 border-amber-400 bg-amber-50 p-5 print:break-inside-avoid">
            <div>
              <h2 className="text-xs font-bold tracking-widest text-zinc-500">VALOR OFERTADO</h2>
              <p className="text-sm text-zinc-500">Pagamento após conferência final</p>
            </div>
            <p className="text-3xl font-bold">{p.oferta}</p>
          </section>
        )}

        <p className="mt-6 text-justify text-xs leading-relaxed text-zinc-600">{p.loja.termos}</p>

        {!p.bloqueada && (
          <section className="mt-14 grid grid-cols-2 gap-10 text-center text-sm print:break-inside-avoid">
            <p className="border-t border-zinc-900 pt-1">{p.clienteNome ?? "Cliente"}</p>
            <p className="border-t border-zinc-900 pt-1">
              {p.loja.nome} · {p.atendente}
            </p>
          </section>
        )}

        <footer className="mt-10 text-center text-[11px] text-zinc-400">
          Proposta {p.numero} · {p.loja.nome} · gerada pelo Avalia Mais
        </footer>
      </article>
    </main>
  );
}
