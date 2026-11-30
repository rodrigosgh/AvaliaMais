"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { esquemaConfiguracao, primeiroErro } from "@/lib/avaliacao/esquema";
import {
  centavos,
  esquemaModeloAtivo,
  esquemaNovoModelo,
  esquemaPrecos,
} from "@/lib/catalogo/esquema";
import { gerarIdModeloLoja } from "@/lib/catalogo/tipos";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Ações administrativas da loja. Cada ação:
 * 1. confere no servidor se o usuário é administrador;
 * 2. valida toda a entrada (nunca confia no navegador);
 * 3. grava somente na loja do administrador; o banco aplica de novo as
 *    regras de acesso (RLS) e recusa qualquer dado de outra loja.
 */

export type ResultadoAcao = { ok: true; mensagem: string } | { ok: false; erro: string };

const ERRO_BANCO = "Não foi possível salvar. Tente novamente.";

export async function salvarConfiguracao(entrada: unknown): Promise<ResultadoAcao> {
  const admin = await exigirAdmin();
  const validacao = esquemaConfiguracao.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("configuracao")
    .update({ dados: validacao.data })
    .eq("loja_id", admin.loja.id)
    .select("loja_id");
  if (error || !data?.length) return { ok: false, erro: ERRO_BANCO };

  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Configurações salvas." };
}

/** Dono de cada modelo informado: null = catálogo global. */
async function donosDosModelos(ids: string[]) {
  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("modelos")
    .select("id, loja_id")
    .in("id", [...new Set(ids)]);
  if (error || !data) return null;
  return new Map(data.map((m) => [m.id as string, m.loja_id as string | null]));
}

export async function salvarPrecos(entrada: unknown): Promise<ResultadoAcao> {
  const admin = await exigirAdmin();
  const validacao = esquemaPrecos.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };

  const donos = await donosDosModelos(validacao.data.map((p) => p.modeloId));
  if (!donos) return { ok: false, erro: ERRO_BANCO };

  const globais = [];
  const proprios = [];
  for (const p of validacao.data) {
    const dono = donos.get(p.modeloId);
    if (dono === undefined) return { ok: false, erro: "Modelo não encontrado." };
    if (dono === null) globais.push(p);
    else if (dono === admin.loja.id) proprios.push(p);
    else return { ok: false, erro: "Modelo não encontrado." };
  }

  const supabase = await criarClienteServidor();

  // Modelos do catálogo global: a loja grava o próprio preço.
  if (globais.length > 0) {
    const { error } = await supabase.from("precos_loja").upsert(
      globais.map((p) => ({
        loja_id: admin.loja.id,
        modelo_id: p.modeloId,
        armazenamento_gb: p.armazenamentoGb,
        preco: centavos(p.precoBase),
      })),
      { onConflict: "loja_id,modelo_id,armazenamento_gb" },
    );
    if (error) return { ok: false, erro: ERRO_BANCO };
  }

  // Modelos próprios: o preço fica no próprio cadastro.
  for (const p of proprios) {
    const { error } = await supabase
      .from("variantes")
      .update({ preco_base: centavos(p.precoBase) })
      .eq("modelo_id", p.modeloId)
      .eq("armazenamento_gb", p.armazenamentoGb);
    if (error) return { ok: false, erro: ERRO_BANCO };
  }

  revalidatePath("/", "layout");
  const n = validacao.data.length;
  return { ok: true, mensagem: `${n} ${n === 1 ? "preço atualizado" : "preços atualizados"}.` };
}

/** Volta um modelo global ao preço de referência da plataforma. */
export async function usarPrecoReferencia(modeloId: unknown): Promise<ResultadoAcao> {
  const admin = await exigirAdmin();
  const validacao = esquemaModeloAtivo.shape.modeloId.safeParse(modeloId);
  if (!validacao.success) return { ok: false, erro: "Dados inválidos." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("precos_loja")
    .delete()
    .eq("loja_id", admin.loja.id)
    .eq("modelo_id", validacao.data);
  if (error) return { ok: false, erro: ERRO_BANCO };

  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Preços de referência restaurados." };
}

export async function definirModeloAtivo(
  modeloId: unknown,
  ativo: unknown,
): Promise<ResultadoAcao> {
  const admin = await exigirAdmin();
  const validacao = esquemaModeloAtivo.safeParse({ modeloId, ativo });
  if (!validacao.success) return { ok: false, erro: "Dados inválidos." };
  const { modeloId: id, ativo: novo } = validacao.data;

  const donos = await donosDosModelos([id]);
  const dono = donos?.get(id);
  if (dono === undefined || (dono !== null && dono !== admin.loja.id)) {
    return { ok: false, erro: "Modelo não encontrado." };
  }

  const supabase = await criarClienteServidor();
  let error;
  if (dono === null) {
    // Modelo global: a loja só escolhe se ele aparece para ela.
    ({ error } = novo
      ? await supabase.from("modelos_ocultos").delete().eq("loja_id", admin.loja.id).eq("modelo_id", id)
      : await supabase
          .from("modelos_ocultos")
          .upsert({ loja_id: admin.loja.id, modelo_id: id }, { ignoreDuplicates: true }));
  } else {
    ({ error } = await supabase.from("modelos").update({ ativo: novo }).eq("id", id));
  }
  if (error) return { ok: false, erro: ERRO_BANCO };

  revalidatePath("/", "layout");
  return { ok: true, mensagem: novo ? "Modelo ativado." : "Modelo desativado." };
}

/** Cadastra um modelo próprio da loja (fora do catálogo global). */
export async function adicionarModelo(entrada: unknown): Promise<ResultadoAcao> {
  const admin = await exigirAdmin();
  const validacao = esquemaNovoModelo.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };
  const { marca, nome, anoLancamento, variantes } = validacao.data;

  const id = gerarIdModeloLoja(admin.loja.id, marca, nome);
  if (!id) return { ok: false, erro: "Nome de modelo inválido." };

  const supabase = await criarClienteServidor();
  const { error: erroModelo } = await supabase
    .from("modelos")
    .insert({ id, marca, nome, ano_lancamento: anoLancamento, loja_id: admin.loja.id });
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
    // Desfaz o modelo para não deixá-lo sem armazenamentos.
    await supabase.from("modelos").delete().eq("id", id);
    return { ok: false, erro: ERRO_BANCO };
  }

  revalidatePath("/", "layout");
  return { ok: true, mensagem: `${marca} ${nome} adicionado aos modelos da loja.` };
}

export async function definirPapel(
  usuarioId: unknown,
  papel: unknown,
): Promise<ResultadoAcao> {
  const admin = await exigirAdmin();
  const validacao = z
    .object({ usuarioId: z.uuid(), papel: z.enum(["admin", "atendente"]) })
    .safeParse({ usuarioId, papel });
  if (!validacao.success) return { ok: false, erro: "Dados inválidos." };
  if (validacao.data.usuarioId === admin.id) {
    return { ok: false, erro: "Você não pode alterar o seu próprio papel." };
  }

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("perfis")
    .update({ papel: validacao.data.papel })
    .eq("id", validacao.data.usuarioId)
    .eq("loja_id", admin.loja.id)
    .select("id");
  if (error || !data?.length) {
    return {
      ok: false,
      erro: error?.code === "P0001" ? error.message : ERRO_BANCO,
    };
  }

  revalidatePath("/admin/usuarios");
  return { ok: true, mensagem: "Papel atualizado." };
}
