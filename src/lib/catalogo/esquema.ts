import { z } from "zod";

export const idModelo = z.string().regex(/^[a-z0-9-]{1,80}$/);

const preco = z
  .number({ error: "Preço inválido." })
  .positive("O preço deve ser maior que zero.")
  .max(999_999, "Preço muito alto.");

export const esquemaPrecos = z
  .array(
    z.object({
      modeloId: idModelo,
      armazenamentoGb: z.number().int().min(1).max(16384),
      precoBase: preco,
    }),
  )
  .min(1)
  .max(1000);

export const esquemaModeloAtivo = z.object({ modeloId: idModelo, ativo: z.boolean() });

export const esquemaNovoModelo = z.object({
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
        precoBase: preco,
      }),
    )
    .min(1, "Inclua ao menos um armazenamento.")
    .max(10)
    .refine(
      (vs) => new Set(vs.map((v) => v.armazenamentoGb)).size === vs.length,
      "Armazenamento repetido.",
    ),
});

export const centavos = (valor: number) => Math.round(valor * 100) / 100;
