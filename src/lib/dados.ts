import "server-only";
import { esquemaConfiguracao } from "./avaliacao/esquema";
import type { ConfiguracaoAvaliacao } from "./avaliacao/tipos";
import type { Papel } from "./auth";
import type { Modelo } from "./catalogo/tipos";
import { criarClienteServidor } from "./supabase/servidor";

export async function obterConfiguracao(): Promise<ConfiguracaoAvaliacao> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("configuracao")
    .select("dados")
    .eq("id", 1)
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
  variantes: { armazenamento_gb: number; preco_base: number | string }[];
}

export async function obterCatalogo(
  { incluirInativos = false } = {},
): Promise<Modelo[]> {
  const supabase = await criarClienteServidor();
  let consulta = supabase
    .from("modelos")
    .select("id, marca, nome, ano_lancamento, ativo, variantes (armazenamento_gb, preco_base)")
    .order("marca")
    .order("ano_lancamento")
    .order("nome");
  if (!incluirInativos) consulta = consulta.eq("ativo", true);

  const { data, error } = await consulta.returns<LinhaModelo[]>();
  if (error || !data) throw new Error("Não foi possível carregar o catálogo.");

  return data.map((m) => ({
    id: m.id,
    marca: m.marca,
    nome: m.nome,
    anoLancamento: m.ano_lancamento,
    ativo: m.ativo,
    variantes: m.variantes
      .map((v) => ({
        armazenamentoGb: v.armazenamento_gb,
        precoBase: Number(v.preco_base),
      }))
      .sort((a, b) => a.armazenamentoGb - b.armazenamentoGb),
  }));
}

export interface PerfilUsuario {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
}

export async function listarUsuarios(): Promise<PerfilUsuario[]> {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .select("id, email, nome, papel")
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
