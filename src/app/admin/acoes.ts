"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirAdmin } from "@/lib/auth";
import { esquemaConfiguracao, primeiroErro } from "@/lib/avaliacao/esquema";
import { gerarIdModelo } from "@/lib/catalogo/tipos";
import { criarClienteServidor } from "@/lib/supabase/servidor";

/**
 * Ações administrativas. Cada ação:
 * 1. confere no servidor se o usuário é administrador;
 * 2. valida toda a entrada (nunca confia no navegador);
 * 3. grava no banco, que aplica novamente as regras de acesso (RLS).
 */

export type ResultadoAcao = { ok: true; mensagem: string } | { ok: false; erro: string };

const ERRO_BANCO = "Não foi possível salvar. Tente novamente.";

export async function salvarConfiguracao(entrada: unknown): Promise<ResultadoAcao> {
  await exigirAdmin();
  const validacao = esquemaConfiguracao.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };

  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("configuracao")
    .update({ dados: validacao.data })
    .eq("id", 1);
  if (error) return { ok: false, erro: ERRO_BANCO };

  revalidatePath("/", "layout");
  return { ok: true, mensagem: "Configurações salvas." };
}

const esquemaPrecos = z
  .array(
    z.object({
      modeloId: z.string().regex(/^[a-z0-9-]{1,80}$/),
      armazenamentoGb: z.number().int().min(1).max(16384),
      precoBase: z
        .number({ error: "Preço inválido." })
        .positive("O preço deve ser maior que zero.")
        .max(999_999, "Preço muito alto."),
    }),
  )
  .min(1)
  .max(1000);

export async function salvarPrecos(entrada: unknown): Promise<ResultadoAcao> {
  await exigirAdmin();
  const validacao = esquemaPrecos.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };

  const supabase = await criarClienteServidor();
  for (const p of validacao.data) {
    const { error } = await supabase
      .from("variantes")
      .update({ preco_base: Math.round(p.precoBase * 100) / 100 })
      .eq("modelo_id", p.modeloId)
      .eq("armazenamento_gb", p.armazenamentoGb);
    if (error) return { ok: false, erro: ERRO_BANCO };
  }

  revalidatePath("/", "layout");
  const n = validacao.data.length;
  return { ok: true, mensagem: `${n} ${n === 1 ? "preço atualizado" : "preços atualizados"}.` };
}

export async function definirModeloAtivo(
  modeloId: unknown,
  ativo: unknown,
): Promise<ResultadoAcao> {
  await exigirAdmin();
  const validacao = z
    .object({ modeloId: z.string().regex(/^[a-z0-9-]{1,80}$/), ativo: z.boolean() })
    .safeParse({ modeloId, ativo });
  if (!validacao.success) return { ok: false, erro: "Dados inválidos." };

  const supabase = await criarClienteServidor();
  const { error } = await supabase
    .from("modelos")
    .update({ ativo: validacao.data.ativo })
    .eq("id", validacao.data.modeloId);
  if (error) return { ok: false, erro: ERRO_BANCO };

  revalidatePath("/", "layout");
  return { ok: true, mensagem: validacao.data.ativo ? "Modelo ativado." : "Modelo desativado." };
}

const esquemaNovoModelo = z.object({
  marca: z.string().trim().min(1, "Informe a marca.").max(40),
  nome: z.string().trim().min(1, "Informe o nome do modelo.").max(80),
  anoLancamento: z
    .number({ error: "Ano inválido." })
    .int("Ano inválido.")
    .min(2000, "Ano inválido.")
    .max(2100, "Ano inválido."),
  variantes: z
    .array(
      z.object({
        armazenamentoGb: z
          .number({ error: "Armazenamento inválido." })
          .int("Armazenamento inválido.")
          .min(1, "Armazenamento inválido.")
          .max(16384, "Armazenamento inválido."),
        precoBase: z
          .number({ error: "Preço inválido." })
          .positive("O preço deve ser maior que zero.")
          .max(999_999, "Preço muito alto."),
      }),
    )
    .min(1, "Inclua ao menos um armazenamento.")
    .max(10)
    .refine(
      (vs) => new Set(vs.map((v) => v.armazenamentoGb)).size === vs.length,
      "Armazenamento repetido.",
    ),
});

export async function adicionarModelo(entrada: unknown): Promise<ResultadoAcao> {
  await exigirAdmin();
  const validacao = esquemaNovoModelo.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };
  const { marca, nome, anoLancamento, variantes } = validacao.data;

  const id = gerarIdModelo(marca, nome);
  if (!id) return { ok: false, erro: "Nome de modelo inválido." };

  const supabase = await criarClienteServidor();
  const { error: erroModelo } = await supabase
    .from("modelos")
    .insert({ id, marca, nome, ano_lancamento: anoLancamento });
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
      preco_base: Math.round(v.precoBase * 100) / 100,
    })),
  );
  if (erroVariantes) {
    // Desfaz o modelo para não deixá-lo sem armazenamentos.
    await supabase.from("modelos").delete().eq("id", id);
    return { ok: false, erro: ERRO_BANCO };
  }

  revalidatePath("/", "layout");
  return { ok: true, mensagem: `${marca} ${nome} adicionado.` };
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
  const { error } = await supabase
    .from("perfis")
    .update({ papel: validacao.data.papel })
    .eq("id", validacao.data.usuarioId);
  if (error) return { ok: false, erro: ERRO_BANCO };

  revalidatePath("/admin/usuarios");
  return { ok: true, mensagem: "Papel atualizado." };
}
