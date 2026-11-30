import "server-only";
import type { ResultadoAvaliacao } from "./avaliacao/calculo";
import type { Papel, SituacaoLoja } from "./auth";
import type { Situacao } from "./avaliacoes";
import { criarClienteServidor } from "./supabase/servidor";

/*
 * Consultas do painel da plataforma. As funções do banco conferem se o
 * usuário é superadmin; os dados pessoais de clientes vêm mascarados.
 */

export interface ResumoLoja {
  id: string;
  nome: string;
  situacao: SituacaoLoja;
  testeAte: string | null;
  criadoEm: string;
  usuarios: number;
  admins: number;
  avaliacoesTotal: number;
  avaliacoes30d: number;
  compras30d: number;
  valorCompras30d: number;
  ultimaAvaliacao: string | null;
  modelosProprios: number;
  precosAjustados: number;
}

interface LinhaLoja {
  id: string;
  nome: string;
  situacao: SituacaoLoja;
  teste_ate: string | null;
  criado_em: string;
  usuarios: number;
  admins: number;
  avaliacoes_total: number;
  avaliacoes_30d: number;
  compras_30d: number;
  valor_compras_30d: number | string;
  ultima_avaliacao: string | null;
  modelos_proprios: number;
  precos_ajustados: number;
}

export async function listarLojas(): Promise<ResumoLoja[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("plataforma_lojas");
  if (error || !data) throw new Error("Não foi possível carregar as lojas.");
  return (data as LinhaLoja[]).map((l) => ({
    id: l.id,
    nome: l.nome,
    situacao: l.situacao,
    testeAte: l.teste_ate,
    criadoEm: l.criado_em,
    usuarios: Number(l.usuarios),
    admins: Number(l.admins),
    avaliacoesTotal: Number(l.avaliacoes_total),
    avaliacoes30d: Number(l.avaliacoes_30d),
    compras30d: Number(l.compras_30d),
    valorCompras30d: Number(l.valor_compras_30d),
    ultimaAvaliacao: l.ultima_avaliacao,
    modelosProprios: Number(l.modelos_proprios),
    precosAjustados: Number(l.precos_ajustados),
  }));
}

export async function obterResumoLoja(id: string): Promise<ResumoLoja | null> {
  const lojas = await listarLojas();
  return lojas.find((l) => l.id === id) ?? null;
}

export interface UsuarioPlataforma {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
  criadoEm: string;
}

export async function usuariosDaLoja(lojaId: string): Promise<UsuarioPlataforma[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .select("id, email, nome, papel, criado_em")
    .eq("loja_id", lojaId)
    .order("papel")
    .order("nome");
  if (error || !data) throw new Error("Não foi possível carregar os usuários.");
  return data.map((u) => ({
    id: u.id,
    email: u.email,
    nome: u.nome,
    papel: u.papel,
    criadoEm: u.criado_em,
  }));
}

/** Contas cadastradas que ainda não pertencem a nenhuma loja. */
export async function usuariosSemLoja(): Promise<UsuarioPlataforma[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .select("id, email, nome, papel, criado_em")
    .is("loja_id", null)
    .order("criado_em", { ascending: false });
  if (error || !data) throw new Error("Não foi possível carregar os usuários.");
  return data.map((u) => ({
    id: u.id,
    email: u.email,
    nome: u.nome,
    papel: u.papel,
    criadoEm: u.criado_em,
  }));
}

export interface AvaliacaoMascarada {
  id: string;
  numero: number;
  criadoEm: string;
  aparelho: string;
  oferta: number;
  status: ResultadoAvaliacao["status"];
  situacao: Situacao;
  atendenteNome: string;
  clienteNome: string | null;
  clienteTelefone: string | null;
  imei: string | null;
  temObservacoes: boolean;
}

export const POR_PAGINA_PLATAFORMA = 30;

export async function avaliacoesDaLoja(
  lojaId: string,
  pagina = 1,
): Promise<{ itens: AvaliacaoMascarada[]; total: number }> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("plataforma_avaliacoes", {
    p_loja: lojaId,
    p_limite: POR_PAGINA_PLATAFORMA,
    p_deslocamento: (pagina - 1) * POR_PAGINA_PLATAFORMA,
  });
  if (error || !data) throw new Error("Não foi possível carregar as avaliações.");
  const linhas = data as Record<string, unknown>[];
  return {
    total: linhas.length ? Number(linhas[0].total) : 0,
    itens: linhas.map((a) => ({
      id: a.id as string,
      numero: Number(a.numero),
      criadoEm: a.criado_em as string,
      aparelho: a.aparelho as string,
      oferta: Number(a.oferta),
      status: a.status as ResultadoAvaliacao["status"],
      situacao: a.situacao as Situacao,
      atendenteNome: a.atendente_nome as string,
      clienteNome: (a.cliente_nome as string | null) ?? null,
      clienteTelefone: (a.cliente_telefone as string | null) ?? null,
      imei: (a.imei as string | null) ?? null,
      temObservacoes: a.tem_observacoes === true,
    })),
  };
}

export interface AcessoSuporte {
  id: number;
  criadoEm: string;
  usuarioEmail: string;
  avaliacaoNumero: number | null;
  motivo: string;
}

export async function acessosDaLoja(lojaId: string): Promise<AcessoSuporte[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("acessos_suporte")
    .select("id, criado_em, usuario_email, avaliacao_numero, motivo")
    .eq("loja_id", lojaId)
    .order("criado_em", { ascending: false })
    .limit(100);
  if (error || !data) throw new Error("Não foi possível carregar o registro de acessos.");
  return data.map((a) => ({
    id: a.id,
    criadoEm: a.criado_em,
    usuarioEmail: a.usuario_email,
    avaliacaoNumero: a.avaliacao_numero,
    motivo: a.motivo,
  }));
}

export interface ModeloProprio {
  id: string;
  marca: string;
  nome: string;
  ativo: boolean;
}

export async function modelosPropriosDaLoja(lojaId: string): Promise<ModeloProprio[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("modelos")
    .select("id, marca, nome, ativo")
    .eq("loja_id", lojaId)
    .order("marca")
    .order("nome");
  if (error || !data) throw new Error("Não foi possível carregar os modelos.");
  return data;
}

/** Lojas para o seletor do cabeçalho (só a conta master enxerga todas). */
export async function opcoesDeLoja(): Promise<{ id: string; nome: string }[]> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.from("lojas").select("id, nome").order("nome");
  return data ?? [];
}
