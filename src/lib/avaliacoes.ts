import "server-only";
import type { ResultadoAvaliacao } from "./avaliacao/calculo";
import { esquemaConfiguracao } from "./avaliacao/esquema";
import type { ConfiguracaoAvaliacao, RespostasAvaliacao } from "./avaliacao/tipos";
import { criarClienteServidor } from "./supabase/servidor";

export type Situacao = "pendente" | "aceita" | "recusada";
export const SITUACOES: Situacao[] = ["pendente", "aceita", "recusada"];

export interface ResumoAvaliacao {
  numero: number;
  criadoEm: string;
  aparelho: string;
  oferta: number;
  status: ResultadoAvaliacao["status"];
  situacao: Situacao;
  clienteNome: string | null;
  atendenteNome: string;
}

export interface DetalheAvaliacao extends ResumoAvaliacao {
  precoBase: number;
  respostas: RespostasAvaliacao;
  resultado: ResultadoAvaliacao;
  configuracao: ConfiguracaoAvaliacao | null;
  clienteTelefone: string | null;
  imei: string | null;
  observacoes: string | null;
}

const COLUNAS_RESUMO =
  "numero, criado_em, aparelho, oferta, status, situacao, cliente_nome, atendente_nome";

interface LinhaResumo {
  numero: number;
  criado_em: string;
  aparelho: string;
  oferta: number | string;
  status: ResultadoAvaliacao["status"];
  situacao: Situacao;
  cliente_nome: string | null;
  atendente_nome: string;
}

function paraResumo(l: LinhaResumo): ResumoAvaliacao {
  return {
    numero: l.numero,
    criadoEm: l.criado_em,
    aparelho: l.aparelho,
    oferta: Number(l.oferta),
    status: l.status,
    situacao: l.situacao,
    clienteNome: l.cliente_nome,
    atendenteNome: l.atendente_nome,
  };
}

export const POR_PAGINA = 20;

/**
 * Lista avaliações visíveis ao usuário logado (o banco aplica a regra:
 * atendente vê as próprias, admin vê todas as da loja).
 */
export async function listarAvaliacoes(lojaId: string, {
  busca = "",
  situacao,
  pagina = 1,
  limite = POR_PAGINA,
}: {
  busca?: string;
  situacao?: Situacao;
  pagina?: number;
  limite?: number;
} = {}): Promise<{ itens: ResumoAvaliacao[]; total: number }> {
  const supabase = await criarClienteServidor();
  const inicio = (pagina - 1) * limite;
  let consulta = supabase
    .from("avaliacoes")
    .select(COLUNAS_RESUMO, { count: "exact" })
    .eq("loja_id", lojaId)
    .order("criado_em", { ascending: false })
    .range(inicio, inicio + limite - 1);

  if (situacao) consulta = consulta.eq("situacao", situacao);

  // Remove caracteres com significado na sintaxe de filtros do PostgREST.
  const termo = busca.replace(/[^\p{L}\p{N} -]/gu, "").trim().slice(0, 60);
  if (/^\d{1,9}$/.test(termo)) {
    consulta = consulta.eq("numero", Number(termo));
  } else if (termo) {
    consulta = consulta.or(`aparelho.ilike.*${termo}*,cliente_nome.ilike.*${termo}*`);
  }

  const { data, error, count } = await consulta.returns<LinhaResumo[]>();
  if (error || !data) throw new Error("Não foi possível carregar o histórico.");
  return { itens: data.map(paraResumo), total: count ?? data.length };
}

export async function obterAvaliacao(
  lojaId: string,
  numero: number,
): Promise<DetalheAvaliacao | null> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("avaliacoes")
    .select(
      `${COLUNAS_RESUMO}, preco_base, respostas, resultado, configuracao, cliente_telefone, imei, observacoes`,
    )
    .eq("loja_id", lojaId)
    .eq("numero", numero)
    .maybeSingle();
  if (error) throw new Error("Não foi possível carregar a avaliação.");
  if (!data) return null;

  const configuracao = esquemaConfiguracao.safeParse(data.configuracao);
  return {
    ...paraResumo(data as LinhaResumo),
    precoBase: Number(data.preco_base),
    respostas: data.respostas as RespostasAvaliacao,
    resultado: data.resultado as ResultadoAvaliacao,
    configuracao: configuracao.success ? configuracao.data : null,
    clienteTelefone: data.cliente_telefone,
    imei: data.imei,
    observacoes: data.observacoes,
  };
}
