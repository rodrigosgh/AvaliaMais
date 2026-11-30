import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AvaliacoesMascaradas } from "@/components/plataforma/AvaliacoesMascaradas";
import { EditorLoja } from "@/components/plataforma/FormulariosPlataforma";
import { SeloLoja } from "@/components/plataforma/SeloLoja";
import { exigirSuperadmin } from "@/lib/auth";
import { obterConfiguracao } from "@/lib/dados";
import { formatarDataHora, formatarMoeda } from "@/lib/formatar";
import {
  acessosDaLoja,
  avaliacoesDaLoja,
  modelosPropriosDaLoja,
  obterResumoLoja,
  POR_PAGINA_PLATAFORMA,
  usuariosDaLoja,
} from "@/lib/plataforma";

export const metadata: Metadata = { title: "Loja · Plataforma · Avalia Mais" };

const ABAS = [
  { id: "resumo", rotulo: "Resumo" },
  { id: "usuarios", rotulo: "Usuários" },
  { id: "configuracao", rotulo: "Configuração" },
  { id: "avaliacoes", rotulo: "Avaliações" },
  { id: "acessos", rotulo: "Acessos a dados" },
] as const;

type Aba = (typeof ABAS)[number]["id"];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

export default async function LojaPlataformaPage({ params, searchParams }: PageProps<"/plataforma/lojas/[id]">) {
  await exigirSuperadmin();
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const busca = await searchParams;
  const abaParam = typeof busca.aba === "string" ? busca.aba : "resumo";
  const aba: Aba = ABAS.some((a) => a.id === abaParam) ? (abaParam as Aba) : "resumo";
  const pagina = Math.min(Math.max(1, Number.parseInt(String(busca.pagina ?? ""), 10) || 1), 1000);

  const loja = await obterResumoLoja(id);
  if (!loja) notFound();

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">
      <Link href="/plataforma" className="text-sm font-medium text-amber-700 hover:underline dark:text-amber-400">
        ← Todas as lojas
      </Link>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">{loja.nome}</h1>
        <SeloLoja situacao={loja.situacao} testeAte={loja.testeAte} />
      </div>
      <p className="mt-1 text-sm text-zinc-500">Cliente desde {formatarDataHora(loja.criadoEm)}</p>

      <nav aria-label="Seções da loja" className="mt-6 -mx-4 overflow-x-auto px-4">
        <ul className="flex min-w-max gap-1 border-b border-zinc-200 dark:border-zinc-800">
          {ABAS.map((a) => (
            <li key={a.id}>
              <Link
                href={a.id === "resumo" ? `/plataforma/lojas/${id}` : `/plataforma/lojas/${id}?aba=${a.id}`}
                aria-current={aba === a.id ? "page" : undefined}
                className={`block border-b-2 px-3 py-2 text-sm font-medium ${
                  aba === a.id
                    ? "border-amber-500 text-zinc-900 dark:text-white"
                    : "border-transparent text-zinc-500 hover:text-zinc-900 dark:hover:text-white"
                }`}
              >
                {a.rotulo}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className="mt-6">
        {aba === "resumo" && <AbaResumo loja={loja} />}
        {aba === "usuarios" && <AbaUsuarios lojaId={id} />}
        {aba === "configuracao" && <AbaConfiguracao lojaId={id} />}
        {aba === "avaliacoes" && <AbaAvaliacoes lojaId={id} pagina={pagina} />}
        {aba === "acessos" && <AbaAcessos lojaId={id} />}
      </div>
    </main>
  );
}

type Resumo = NonNullable<Awaited<ReturnType<typeof obterResumoLoja>>>;

function Cartao({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
      <h2 className="font-semibold">{titulo}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

async function AbaResumo({ loja }: { loja: Resumo }) {
  const proprios = await modelosPropriosDaLoja(loja.id);
  const numeros = [
    { rotulo: "Usuários", valor: `${loja.usuarios} (${loja.admins} admin)` },
    { rotulo: "Avaliações no total", valor: String(loja.avaliacoesTotal) },
    { rotulo: "Avaliações (30 dias)", valor: String(loja.avaliacoes30d) },
    { rotulo: "Compras (30 dias)", valor: `${loja.compras30d} · ${formatarMoeda(loja.valorCompras30d)}` },
    { rotulo: "Última avaliação", valor: loja.ultimaAvaliacao ? formatarDataHora(loja.ultimaAvaliacao) : "—" },
    { rotulo: "Preços ajustados", valor: String(loja.precosAjustados) },
  ];

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-3 md:grid-cols-3">
        {numeros.map((n) => (
          <div key={n.rotulo} className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800">
            <dt className="text-xs font-medium text-zinc-500">{n.rotulo}</dt>
            <dd className="mt-1 font-semibold tabular-nums">{n.valor}</dd>
          </div>
        ))}
      </dl>

      <Cartao titulo="Situação da loja">
        <EditorLoja loja={{ id: loja.id, nome: loja.nome, situacao: loja.situacao, testeAte: loja.testeAte }} />
      </Cartao>

      <Cartao titulo={`Modelos próprios (${proprios.length})`}>
        {proprios.length === 0 ? (
          <p className="text-sm text-zinc-500">A loja usa apenas o catálogo global.</p>
        ) : (
          <>
            <p className="mb-2 text-sm text-zinc-500">
              Modelos que a loja cadastrou por conta própria. Os mais comuns são bons candidatos ao catálogo global.
            </p>
            <ul className="flex flex-wrap gap-2">
              {proprios.map((m) => (
                <li
                  key={m.id}
                  className={`rounded-full border border-zinc-200 px-3 py-1 text-sm dark:border-zinc-800 ${m.ativo ? "" : "opacity-50"}`}
                >
                  {m.marca} {m.nome}
                </li>
              ))}
            </ul>
          </>
        )}
      </Cartao>
    </div>
  );
}

async function AbaUsuarios({ lojaId }: { lojaId: string }) {
  const usuarios = await usuariosDaLoja(lojaId);
  return (
    <Cartao titulo={`Usuários (${usuarios.length})`}>
      <ul className="divide-y divide-zinc-200 dark:divide-zinc-800">
        {usuarios.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
            <div className="min-w-0">
              <span className="block font-semibold">{u.nome}</span>
              <span className="break-all text-sm text-zinc-500">{u.email}</span>
            </div>
            <div className="text-right">
              <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium dark:bg-zinc-800">
                {u.papel === "admin" ? "Administrador" : "Atendente"}
              </span>
              <span className="mt-1 block text-xs text-zinc-500">desde {formatarDataHora(u.criadoEm)}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs text-zinc-500">
        O papel de cada usuário é definido pelo administrador da loja. Contas novas aparecem em
        &quot;Contas aguardando vínculo&quot; na visão geral.
      </p>
    </Cartao>
  );
}

async function AbaConfiguracao({ lojaId }: { lojaId: string }) {
  const config = await obterConfiguracao(lojaId);
  const r = config.regras;
  const regras = [
    { rotulo: "Margem de lucro", valor: `${r.margemLucro}%` },
    { rotulo: "Custo fixo por aparelho", valor: formatarMoeda(r.custoFixo) },
    { rotulo: "Depreciação máxima", valor: `${r.depreciacaoMaxima}%` },
    { rotulo: "Arredondamento", valor: formatarMoeda(r.arredondamento) },
    { rotulo: "Oferta mínima", valor: formatarMoeda(r.ofertaMinima) },
  ];

  return (
    <div className="space-y-6">
      <p className="text-sm text-zinc-500">Somente leitura. Quem altera é o administrador da loja.</p>

      <Cartao titulo="Regras de preço">
        <dl className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          {regras.map((x) => (
            <div key={x.rotulo}>
              <dt className="text-xs text-zinc-500">{x.rotulo}</dt>
              <dd className="font-semibold tabular-nums">{x.valor}</dd>
            </div>
          ))}
        </dl>
      </Cartao>

      <Cartao titulo={`Aspectos avaliados (${config.aspectos.length})`}>
        <div className="-mx-5 overflow-x-auto px-5">
          <table className="w-full min-w-[28rem] text-sm">
            <thead>
              <tr className="text-left text-xs text-zinc-500">
                <th className="py-2 font-medium">Aspecto</th>
                {[1, 2, 3, 4, 5].map((n) => (
                  <th key={n} className="py-2 text-right font-medium">
                    Nota {n}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 dark:divide-zinc-800">
              {config.aspectos.map((a) => (
                <tr key={a.id}>
                  <td className="py-2">{a.nome}</td>
                  {([1, 2, 3, 4, 5] as const).map((n) => (
                    <td key={n} className="py-2 text-right tabular-nums text-zinc-600 dark:text-zinc-400">
                      {a.depreciacao[n] ? `−${a.depreciacao[n]}%` : "—"}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Cartao>

      <Cartao titulo={`Verificações (${config.verificacoes.length})`}>
        <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
          {config.verificacoes.map((v) => (
            <li key={v.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span>{v.pergunta}</span>
              <span className="text-zinc-600 dark:text-zinc-400">
                {v.impedeCompra ? "Impede a compra" : v.depreciacao ? `−${v.depreciacao}%` : "Sem desconto"}
              </span>
            </li>
          ))}
        </ul>
      </Cartao>

      <Cartao titulo="Dados para a proposta">
        {config.loja ? (
          <dl className="grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-zinc-500">Nome na proposta</dt>
              <dd>{config.loja.nome}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">CNPJ</dt>
              <dd>{config.loja.cnpj ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Telefone</dt>
              <dd>{config.loja.telefone ?? "—"}</dd>
            </div>
            <div>
              <dt className="text-xs text-zinc-500">Validade da proposta</dt>
              <dd>{config.loja.validadeDias} dias</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-xs text-zinc-500">Endereço</dt>
              <dd>{config.loja.endereco ?? "—"}</dd>
            </div>
          </dl>
        ) : (
          <p className="text-sm text-zinc-500">A loja ainda não preencheu os dados da proposta.</p>
        )}
      </Cartao>
    </div>
  );
}

async function AbaAvaliacoes({ lojaId, pagina }: { lojaId: string; pagina: number }) {
  const { itens, total } = await avaliacoesDaLoja(lojaId, pagina);
  const paginas = Math.max(1, Math.ceil(total / POR_PAGINA_PLATAFORMA));
  const link = (p: number) => `/plataforma/lojas/${lojaId}?aba=avaliacoes${p > 1 ? `&pagina=${p}` : ""}`;

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-zinc-100 p-4 text-sm text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
        Os dados pessoais dos clientes aparecem mascarados (LGPD). Para ver um registro completo, informe
        o motivo: o acesso fica registrado e a loja pode consultá-lo.
      </p>
      {itens.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-zinc-700">
          Nenhuma avaliação registrada.
        </p>
      ) : (
        <AvaliacoesMascaradas itens={itens} />
      )}
      {paginas > 1 && (
        <nav className="flex items-center justify-between text-sm" aria-label="Paginação">
          {pagina > 1 ? <Link href={link(pagina - 1)} className="font-medium">← Anteriores</Link> : <span />}
          <span className="text-zinc-500">
            Página {pagina} de {paginas} · {total} avaliações
          </span>
          {pagina < paginas ? <Link href={link(pagina + 1)} className="font-medium">Próximas →</Link> : <span />}
        </nav>
      )}
    </div>
  );
}

async function AbaAcessos({ lojaId }: { lojaId: string }) {
  const acessos = await acessosDaLoja(lojaId);
  return (
    <Cartao titulo="Registro de acessos a dados pessoais">
      {acessos.length === 0 ? (
        <p className="text-sm text-zinc-500">Nenhum acesso a dados pessoais desta loja.</p>
      ) : (
        <ul className="divide-y divide-zinc-200 text-sm dark:divide-zinc-800">
          {acessos.map((a) => (
            <li key={a.id} className="py-2">
              <p>
                <span className="font-medium">{a.usuarioEmail}</span>
                {a.avaliacaoNumero !== null && <> · avaliação #{String(a.avaliacaoNumero).padStart(5, "0")}</>}
              </p>
              <p className="text-zinc-600 dark:text-zinc-400">{a.motivo}</p>
              <p className="text-xs text-zinc-500">{formatarDataHora(a.criadoEm)}</p>
            </li>
          ))}
        </ul>
      )}
    </Cartao>
  );
}
