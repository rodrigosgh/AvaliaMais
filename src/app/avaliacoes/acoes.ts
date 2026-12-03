"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { exigirUsuario } from "@/lib/auth";
import { esquemaDadosCliente } from "@/lib/avaliacao/cliente";
import { primeiroErro } from "@/lib/avaliacao/esquema";
import { criarClienteServidor } from "@/lib/supabase/servidor";

const id = z.string().regex(/^[a-z0-9-]{1,80}$/);

const esquemaRegistro = z
  .object({
    modeloId: id,
    armazenamentoGb: z.number().int().min(1).max(16384),
    respostas: z.object({
      notas: z.record(id, z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)])),
      verificacoes: z.record(id, z.boolean()),
    }),
  })
  .and(esquemaDadosCliente)
  .refine(
    (d) =>
      Object.keys(d.respostas.notas).length <= 60 &&
      Object.keys(d.respostas.verificacoes).length <= 30,
    "Respostas inválidas.",
  );

export type ResultadoRegistro = { ok: true; numero: number } | { ok: false; erro: string };

/**
 * Registra a avaliação. O valor NÃO é enviado: o banco recalcula tudo
 * a partir do preço e da configuração vigentes (gatilho preparar_avaliacao).
 */
export async function registrarAvaliacao(entrada: unknown): Promise<ResultadoRegistro> {
  await exigirUsuario();
  const validacao = esquemaRegistro.safeParse(entrada);
  if (!validacao.success) return { ok: false, erro: primeiroErro(validacao.error) };
  const d = validacao.data;

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("avaliacoes")
    .insert({
      modelo_id: d.modeloId,
      armazenamento_gb: d.armazenamentoGb,
      respostas: d.respostas,
      cliente_nome: d.clienteNome ?? null,
      cliente_telefone: d.clienteTelefone ?? null,
      imei: d.imei ?? null,
      observacoes: d.observacoes ?? null,
    })
    .select("numero")
    .single();

  if (error || !data) {
    // P0001: mensagens de regra de negócio geradas pelo próprio banco.
    const erro =
      error?.code === "P0001" ? error.message : "Não foi possível registrar a avaliação.";
    return { ok: false, erro };
  }

  revalidatePath("/avaliacoes");
  return { ok: true, numero: data.numero };
}

export async function definirSituacao(
  numero: unknown,
  situacao: unknown,
): Promise<{ ok: boolean; erro?: string }> {
  await exigirUsuario();
  const validacao = z
    .object({
      numero: z.number().int().positive(),
      situacao: z.enum(["pendente", "aceita", "recusada"]),
    })
    .safeParse({ numero, situacao });
  if (!validacao.success) return { ok: false, erro: "Dados inválidos." };

  const supabase = await criarClienteServidor();
  const { data, error } = await supabase
    .from("avaliacoes")
    .update({ situacao: validacao.data.situacao })
    .eq("numero", validacao.data.numero)
    .select("numero");
  if (error || !data?.length) return { ok: false, erro: "Não foi possível atualizar." };

  revalidatePath("/avaliacoes", "layout");
  revalidatePath("/inicio");
  return { ok: true };
}
