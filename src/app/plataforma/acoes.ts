"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ResultadoAcao } from "@/app/admin/acoes";
import { exigirSuperadmin } from "@/lib/auth";
import { esquemaConfiguracao, primeiroErro } from "@/lib/avaliacao/esquema";
import {
  centavos,
  esquemaModeloAtivo,
  esquemaNovoModelo,
  esquemaPrecos,
} from "@/lib/catalogo/esquema";
import { gerarIdModelo } from "@/lib/catalogo/tipos";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Ações da administração da plataforma. Além da conferência aqui, cada
 * operação é validada pelo banco (RLS e funções que exigem superadmin).
 */

const ERRO_BANCO = "Não foi possível salvar. Tente novamente.";

function erroDoBanco(error: { code?: string; message: string } | null) {
  return error?.code === "P0001" ? error.message : ERRO_BANCO;
}

// ---------------------------------------------------------------------
// Catálogo global
// ---------------------------------------------------------------------

export async function salvarPrecosGlobais(entrada: unknown): Promise<ResultadoAcao> {
  await exigirSuperadmin();
  const validacao = esquemaPrecos.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };

  const supabase = await criarClienteServidor();
  for (const p of validacao.data) {
    const { data, error } = await supabase
      .from("variantes")
      .update({ preco_base: centavos(p.precoBase) })
      .eq("modelo_id", p.modeloId)
      .eq("armazenamento_gb", p.armazenamentoGb)
      .select("modelo_id");
    if (error || !data?.length) return { ok: false, erro: ERRO_BANCO };
  }

  revalidatePath("/", "layout");
  const n = validacao.data.length;
  return {
    ok: true,
    mensagem: `${n} ${n === 1 ? "preço de referência atualizado" : "preços de referência atualizados"}.`,
  };
}

export async function definirModeloGlobalAtivo(
  modeloId: unknown,
  ativo: unknown,
): Promise<ResultadoAcao> {
  await exigirSuperadmin();
  const validacao = esquemaModeloAtivo.safeParse({ modeloId, ativo });
  if (!validacao.success) return { ok: false, erro: "Dados inválidos." };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("modelos")
    .update({ ativo: validacao.data.ativo })
    .eq("id", validacao.data.modeloId)
    .is("loja_id", null)
    .select("id");
  if (error || !data?.length) return { ok: false, erro: ERRO_BANCO };

  revalidatePath("/", "layout");
  return {
    ok: true,
    mensagem: validacao.data.ativo
      ? "Modelo disponível para todas as lojas."
      : "Modelo retirado do catálogo de todas as lojas.",
  };
}

export async function adicionarModeloGlobal(entrada: unknown): Promise<ResultadoAcao> {
  await exigirSuperadmin();
  const validacao = esquemaNovoModelo.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };
  const { marca, nome, anoLancamento, variantes } = validacao.data;

  const id = gerarIdModelo(marca, nome);
  if (!id) return { ok: false, erro: "Nome de modelo inválido." };

  const supabase = await criarClienteServidor();
  const { error: erroModelo } = await supabase
    .from("modelos")
    .insert({ id, marca, nome, ano_lancamento: anoLancamento, loja_id: null });
  if (erroModelo) {
    return {
      ok: false,
      erro: erroModelo.code === "23505" ? "Este modelo já está cadastrado." : ERRO_BANCO,
    };
  }

  const { error: erroVariantes } = await supabase.from("variantes").insert(
    variantes.map((v) => ({
      modelo_id: id,
      armazenamento_gb: v.armazenamentoGb,
      preco_base: centavos(v.precoBase),
    })),
  );
  if (erroVariantes) {
    await supabase.from("modelos").delete().eq("id", id);
    return { ok: false, erro: ERRO_BANCO };
  }

  revalidatePath("/", "layout");
  return { ok: true, mensagem: `${marca} ${nome} adicionado ao catálogo de todas as lojas.` };
}

// ---------------------------------------------------------------------
// Lojas
// ---------------------------------------------------------------------

const esquemaNovaLoja = z.object({
  nome: z.string().trim().min(1, "Informe o nome da loja.").max(80, "Nome muito longo."),
  diasTeste: z
    .number({ error: "Informe os dias de teste." })
    .int("Use um número inteiro.")
    .min(0, "Mínimo 0 dias.")
    .max(365, "Máximo 365 dias."),
});

export type ResultadoCriacao = { ok: true; id: string } | { ok: false; erro: string };

export async function criarLoja(entrada: unknown): Promise<ResultadoCriacao> {
  await exigirSuperadmin();
  const validacao = esquemaNovaLoja.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase.rpc("plataforma_criar_loja", {
    p_nome: validacao.data.nome,
    p_dias_teste: validacao.data.diasTeste,
  });
  if (error || typeof data !== "string") return { ok: false, erro: erroDoBanco(error) };

  revalidatePath("/plataforma");
  return { ok: true, id: data };
}

const esquemaAtualizacaoLoja = z.object({
  lojaId: z.uuid(),
  nome: z.string().trim().min(1, "Informe o nome da loja.").max(80, "Nome muito longo."),
  situacao: z.enum(["teste", "ativa", "suspensa"]),
  /** Data (AAAA-MM-DD) do fim do teste; só vale para a situação "teste". */
  testeAte: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Data inválida.")
    .nullable(),
});

export async function atualizarLoja(entrada: unknown): Promise<ResultadoAcao> {
  await exigirSuperadmin();
  const validacao = esquemaAtualizacaoLoja.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };
  const { lojaId, nome, situacao, testeAte } = validacao.data;
  if (situacao === "teste" && !testeAte) {
    return { ok: false, erro: "Informe até quando vai o período de teste." };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("lojas")
    .update({
      nome,
      situacao,
      // Fim do dia no horário de Brasília.
      teste_ate: situacao === "teste" && testeAte ? `${testeAte}T23:59:59-03:00` : null,
    })
    .eq("id", lojaId)
    .select("id");
  if (error || !data?.length) return { ok: false, erro: ERRO_BANCO };

  revalidatePath("/plataforma", "layout");
  return { ok: true, mensagem: "Loja atualizada." };
}

const esquemaVinculo = z.object({
  usuarioId: z.uuid(),
  lojaId: z.uuid(),
  papel: z.enum(["admin", "atendente"]),
});

export async function vincularUsuario(entrada: unknown): Promise<ResultadoAcao> {
  await exigirSuperadmin();
  const validacao = esquemaVinculo.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: "Dados inválidos." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("plataforma_vincular_usuario", {
    p_usuario: validacao.data.usuarioId,
    p_loja: validacao.data.lojaId,
    p_papel: validacao.data.papel,
  });
  if (error) return { ok: false, erro: erroDoBanco(error) };

  revalidatePath("/plataforma", "layout");
  return { ok: true, mensagem: "Usuário vinculado à loja." };
}

// ---------------------------------------------------------------------
// Dados pessoais (LGPD): revelação sempre registrada
// ---------------------------------------------------------------------

export interface DadosRevelados {
  clienteNome: string | null;
  clienteTelefone: string | null;
  imei: string | null;
  observacoes: string | null;
}

export type ResultadoRevelacao = { ok: true; dados: DadosRevelados } | { ok: false; erro: string };

const esquemaRevelacao = z.object({
  avaliacaoId: z.uuid(),
  motivo: z
    .string()
    .trim()
    .min(3, "Informe o motivo do acesso.")
    .max(200, "Motivo muito longo (máx. 200)."),
});

export async function revelarAvaliacao(entrada: unknown): Promise<ResultadoRevelacao> {
  await exigirSuperadmin();
  const validacao = esquemaRevelacao.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .rpc("plataforma_revelar_avaliacao", {
      p_avaliacao: validacao.data.avaliacaoId,
      p_motivo: validacao.data.motivo,
    })
    .maybeSingle<{
      cliente_nome: string | null;
      cliente_telefone: string | null;
      imei: string | null;
      observacoes: string | null;
    }>();
  if (error || !data) return { ok: false, erro: erroDoBanco(error) };

  revalidatePath("/plataforma", "layout");
  return {
    ok: true,
    dados: {
      clienteNome: data.cliente_nome,
      clienteTelefone: data.cliente_telefone,
      imei: data.imei,
      observacoes: data.observacoes,
    },
  };
}

// ---------------------------------------------------------------------
// Configuração das lojas e troca da loja em operação
// ---------------------------------------------------------------------

/** Margens, depreciações e regras de qualquer loja (conta master). */
export async function salvarConfiguracaoDaLoja(
  lojaId: unknown,
  entrada: unknown,
): Promise<ResultadoAcao> {
  await exigirSuperadmin();
  const id = z.uuid().safeParse(lojaId);
  if (!id.success) return { ok: false, erro: "Loja inválida." };
  const validacao = esquemaConfiguracao.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("configuracao")
    .update({ dados: validacao.data })
    .eq("loja_id", id.data)
    .select("loja_id");
  if (error || !data?.length) return { ok: false, erro: ERRO_BANCO };

  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Configuração da loja salva." };
}

/** Passa a operar como administrador de outra loja (fica registrado). */
export async function trocarLoja(lojaId: unknown): Promise<ResultadoAcao> {
  await exigirSuperadmin();
  const id = z.uuid().safeParse(lojaId);
  if (!id.success) return { ok: false, erro: "Loja inválida." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase.rpc("plataforma_trocar_loja", { p_loja: id.data });
  if (error) return { ok: false, erro: erroDoBanco(error) };

  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Loja alterada." };
}
