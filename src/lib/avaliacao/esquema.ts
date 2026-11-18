import { z } from "zod";

const identificador = z
  .string()
  .regex(/^[a-z0-9-]{1,60}$/, "Identificador inválido.");

const percentual = z
  .number({ error: "Informe um número." })
  .min(0, "Mínimo 0%.")
  .max(100, "Máximo 100%.");

const valorEmReais = (maximo: number) =>
  z
    .number({ error: "Informe um número." })
    .min(0, "Não pode ser negativo.")
    .max(maximo, `Máximo ${maximo}.`);

const texto = (maximo: number) =>
  z
    .string()
    .trim()
    .min(1, "Campo obrigatório.")
    .max(maximo, `Máximo de ${maximo} caracteres.`);

const porNota = <T extends z.ZodType>(campo: T) =>
  z.object({ 1: campo, 2: campo, 3: campo, 4: campo, 5: campo });

export const esquemaAspecto = z.object({
  id: identificador,
  nome: texto(60),
  criterios: porNota(texto(120)),
  depreciacao: porNota(percentual),
});

export const esquemaVerificacao = z.object({
  id: identificador,
  pergunta: texto(160),
  respostaProblema: z.boolean(),
  depreciacao: percentual,
  impedeCompra: z.boolean(),
  observacao: z.string().trim().max(200).optional(),
});

export const esquemaRegras = z.object({
  margemLucro: z
    .number({ error: "Informe um número." })
    .min(0, "Mínimo 0%.")
    .max(95, "Máximo 95%."),
  custoFixo: valorEmReais(100_000),
  depreciacaoMaxima: percentual,
  arredondamento: valorEmReais(1_000),
  ofertaMinima: valorEmReais(1_000_000),
});

function semIdsRepetidos(itens: { id: string }[], ctx: z.RefinementCtx, campo: string) {
  const vistos = new Set<string>();
  itens.forEach((item, i) => {
    if (vistos.has(item.id)) {
      ctx.addIssue({ code: "custom", path: [campo, i, "id"], message: "Item duplicado." });
    }
    vistos.add(item.id);
  });
}

const textoOpcional = (maximo: number) =>
  z
    .string()
    .trim()
    .max(maximo, `Máximo de ${maximo} caracteres.`)
    .optional()
    .transform((v) => (v ? v : undefined));

export const esquemaLoja = z.object({
  nome: texto(80),
  cnpj: textoOpcional(20),
  telefone: textoOpcional(30),
  endereco: textoOpcional(160),
  validadeDias: z
    .number({ error: "Informe um número." })
    .int("Use um número inteiro de dias.")
    .min(1, "Mínimo 1 dia.")
    .max(60, "Máximo 60 dias."),
  termos: texto(1200),
});

export const esquemaConfiguracao = z
  .object({
    aspectos: z
      .array(esquemaAspecto)
      .min(1, "Inclua ao menos um aspecto.")
      .max(40, "Máximo de 40 aspectos."),
    verificacoes: z.array(esquemaVerificacao).max(20, "Máximo de 20 verificações."),
    regras: esquemaRegras,
    loja: esquemaLoja.optional(),
  })
  .superRefine((config, ctx) => {
    semIdsRepetidos(config.aspectos, ctx, "aspectos");
    semIdsRepetidos(config.verificacoes, ctx, "verificacoes");
  });

/** Primeira mensagem de erro legível de uma validação. */
export function primeiroErro(erro: z.ZodError): string {
  const problema = erro.issues[0];
  if (!problema) return "Dados inválidos.";
  return problema.message;
}
