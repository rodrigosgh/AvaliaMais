import "server-only";
import { esquemaConfiguracao } from "./avaliacao/esquema";
import type { ConfiguracaoAvaliacao } from "./avaliacao/tipos";
import type { Papel } from "./auth";
import type { Modelo } from "./catalogo/tipos";
import { criarClienteServidor } from "./supabase/servidor";

/*
 * Todas as consultas recebem a loja explicitamente. O banco já isola as
 * lojas (RLS), mas a administração da plataforma consegue ler dados de
 * todas elas; filtrar aqui garante que cada tela mostre só a loja certa.
 */

export async function obterConfiguracao(lojaId: string): Promise<ConfiguracaoAvaliacao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("configuracao")
    .select("dados")
    .eq("loja_id", lojaId)
    .single();
  if (error || !data) {
    throw new Error("Não foi possível carregar a configuração de avaliação.");
  }
  return esquemaConfiguracao.parse(data.dados);
}

interface LinhaModelo {
  id: string;
  marca: string;
  nome: string;
  ano_lancamento: number;
  ativo: boolean;
  loja_id: string | null;
  variantes: { armazenamento_gb: number; preco_base: number | string }[];
}

interface LinhaPreco {
  modelo_id: string;
  armazenamento_gb: number;
  preco: number | string;
}

const COLUNAS_MODELO =
  "id, marca, nome, ano_lancamento, ativo, loja_id, variantes (armazenamento_gb, preco_base)";

function ordenar(a: Modelo, b: Modelo) {
  return (
    a.marca.localeCompare(b.marca, "pt-BR") ||
    a.anoLancamento - b.anoLancamento ||
    a.nome.localeCompare(b.nome, "pt-BR")
  );
}

/**
 * Catálogo da loja: modelos globais (com os preços e ocultações da loja)
 * mais os modelos próprios dela.
 */
export async function obterCatalogo(
  lojaId: string,
  { incluirInativos = false } = {},
): Promise<Modelo[]> {
  const supabase = await criarClienteServidor();
  const [modelos, precos, ocultos] = await Promise.all([
    supabase
      .from("modelos")
      .select(COLUNAS_MODELO)
      .or(`loja_id.is.null,loja_id.eq.${lojaId}`)
      .returns<LinhaModelo[]>(),
    supabase
      .from("precos_loja")
      .select("modelo_id, armazenamento_gb, preco")
      .eq("loja_id", lojaId)
      .returns<LinhaPreco[]>(),
    supabase.from("modelos_ocultos").select("modelo_id").eq("loja_id", lojaId),
  ]);
  if (modelos.error || precos.error || ocultos.error || !modelos.data) {
    throw new Error("Não foi possível carregar o catálogo.");
  }

  const precoLoja = new Map(
    (precos.data ?? []).map((p) => [`${p.modelo_id}:${p.armazenamento_gb}`, Number(p.preco)]),
  );
  const oculto = new Set((ocultos.data ?? []).map((o) => o.modelo_id as string));

  return modelos.data
    .filter((m) => m.loja_id === lojaId || (m.loja_id === null && m.ativo))
    .map((m): Modelo => {
      const proprio = m.loja_id !== null;
      return {
        id: m.id,
        marca: m.marca,
        nome: m.nome,
        anoLancamento: m.ano_lancamento,
        ativo: proprio ? m.ativo : !oculto.has(m.id),
        proprio,
        variantes: m.variantes
          .map((v) => {
            const referencia = Number(v.preco_base);
            const ajuste = proprio ? undefined : precoLoja.get(`${m.id}:${v.armazenamento_gb}`);
            return {
              armazenamentoGb: v.armazenamento_gb,
              precoBase: ajuste ?? referencia,
              precoReferencia: referencia,
              ajustado: ajuste !== undefined && ajuste !== referencia,
            };
          })
          .sort((a, b) => a.armazenamentoGb - b.armazenamentoGb),
      };
    })
    .filter((m) => incluirInativos || m.ativo)
    .sort(ordenar);
}

/** Catálogo global mantido pela plataforma (inclui modelos desativados). */
export async function obterCatalogoGlobal(): Promise<Modelo[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("modelos")
    .select(COLUNAS_MODELO)
    .is("loja_id", null)
    .returns<LinhaModelo[]>();
  if (error || !data) throw new Error("Não foi possível carregar o catálogo.");

  return data
    .map(
      (m): Modelo => ({
        id: m.id,
        marca: m.marca,
        nome: m.nome,
        anoLancamento: m.ano_lancamento,
        ativo: m.ativo,
        proprio: false,
        variantes: m.variantes
          .map((v) => ({
            armazenamentoGb: v.armazenamento_gb,
            precoBase: Number(v.preco_base),
            precoReferencia: Number(v.preco_base),
            ajustado: false,
          }))
          .sort((a, b) => a.armazenamentoGb - b.armazenamentoGb),
      }),
    )
    .sort(ordenar);
}

export interface PerfilUsuario {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
}

export async function listarUsuarios(lojaId: string): Promise<PerfilUsuario[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .select("id, email, nome, papel")
    .eq("loja_id", lojaId)
    .order("nome")
    .returns<PerfilUsuario[]>();
  if (error || !data) throw new Error("Não foi possível carregar os usuários.");
  return data;
}

/** Marcas distintas presentes no catálogo, em ordem alfabética. */
export function marcasDoCatalogo(modelos: Modelo[]): string[] {
  return [...new Set(modelos.map((m) => m.marca))].sort((a, b) =>
    a.localeCompare(b, "pt-BR"),
  );
}
