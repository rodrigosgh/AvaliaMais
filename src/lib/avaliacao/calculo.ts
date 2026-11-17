import type { ConfiguracaoAvaliacao, Nota, RespostasAvaliacao } from "./tipos";

export interface ItemDepreciacao {
  id: string;
  descricao: string;
  /** Nota atribuída (somente aspectos). */
  nota?: Nota;
  /** Depreciação em %. */
  percentual: number;
}

export type StatusAvaliacao = "aprovada" | "abaixo-do-minimo" | "bloqueada";

export interface ResultadoAvaliacao {
  status: StatusAvaliacao;
  motivosBloqueio: string[];
  itens: ItemDepreciacao[];
  /** Soma das depreciações, antes do teto (%). */
  depreciacaoBruta: number;
  /** Depreciação efetivamente aplicada, após o teto (%). */
  depreciacaoAplicada: number;
  precoBase: number;
  /** Valor estimado de revenda após a depreciação. */
  valorRevenda: number;
  /** Valor que a loja pode pagar ao cliente. */
  oferta: number;
  /** Lucro estimado na revenda (revenda − oferta − custo fixo). */
  lucroEstimado: number;
}

export class AvaliacaoIncompletaError extends Error {
  constructor(public readonly pendentes: string[]) {
    super(`Avaliação incompleta: ${pendentes.join(", ")}`);
    this.name = "AvaliacaoIncompletaError";
  }
}

const arredondarCentavos = (valor: number) => Math.round(valor * 100) / 100;

/** Itens ainda não respondidos na avaliação. */
export function pendenciasAvaliacao(
  respostas: RespostasAvaliacao,
  config: ConfiguracaoAvaliacao,
): string[] {
  return [
    ...config.aspectos
      .filter((a) => respostas.notas[a.id] === undefined)
      .map((a) => a.nome),
    ...config.verificacoes
      .filter((v) => respostas.verificacoes[v.id] === undefined)
      .map((v) => v.pergunta),
  ];
}

export function calcularAvaliacao(
  precoBase: number,
  respostas: RespostasAvaliacao,
  config: ConfiguracaoAvaliacao,
): ResultadoAvaliacao {
  if (!Number.isFinite(precoBase) || precoBase <= 0) {
    throw new RangeError("Preço base deve ser um número positivo.");
  }

  const pendentes = pendenciasAvaliacao(respostas, config);
  if (pendentes.length > 0) throw new AvaliacaoIncompletaError(pendentes);

  const itens: ItemDepreciacao[] = [];
  const motivosBloqueio: string[] = [];

  for (const aspecto of config.aspectos) {
    const nota = respostas.notas[aspecto.id] as Nota;
    const percentual = aspecto.depreciacao[nota];
    if (percentual > 0) {
      itens.push({ id: aspecto.id, descricao: aspecto.nome, nota, percentual });
    }
  }

  for (const v of config.verificacoes) {
    if (respostas.verificacoes[v.id] !== v.respostaProblema) continue;
    if (v.impedeCompra) motivosBloqueio.push(v.observacao ?? v.pergunta);
    if (v.depreciacao > 0) {
      itens.push({ id: v.id, descricao: v.pergunta, percentual: v.depreciacao });
    }
  }

  const { regras } = config;
  const depreciacaoBruta = itens.reduce((soma, i) => soma + i.percentual, 0);
  const depreciacaoAplicada = Math.min(depreciacaoBruta, regras.depreciacaoMaxima);

  const valorRevenda = arredondarCentavos(
    precoBase * (1 - depreciacaoAplicada / 100),
  );
  // Arredondar para centavos antes do piso evita erros de ponto flutuante
  // (ex.: 1349,9999…) e mantém o resultado idêntico ao cálculo do banco.
  const ofertaBruta = arredondarCentavos(
    valorRevenda * (1 - regras.margemLucro / 100) - regras.custoFixo,
  );
  const passo = regras.arredondamento > 0 ? regras.arredondamento : 1;
  const ofertaCalculada = Math.max(0, Math.floor(ofertaBruta / passo) * passo);

  let status: StatusAvaliacao = "aprovada";
  if (motivosBloqueio.length > 0) status = "bloqueada";
  else if (ofertaCalculada < regras.ofertaMinima) status = "abaixo-do-minimo";

  const oferta = status === "bloqueada" ? 0 : ofertaCalculada;

  return {
    status,
    motivosBloqueio,
    itens,
    depreciacaoBruta,
    depreciacaoAplicada,
    precoBase,
    valorRevenda,
    oferta,
    lucroEstimado: arredondarCentavos(valorRevenda - oferta - regras.custoFixo),
  };
}
