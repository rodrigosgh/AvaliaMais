export type Nota = 1 | 2 | 3 | 4 | 5;

export const NOTAS: Nota[] = [1, 2, 3, 4, 5];

export const ROTULO_NOTA: Record<Nota, string> = {
  1: "Péssimo",
  2: "Ruim",
  3: "Regular",
  4: "Bom",
  5: "Ótimo",
};

/** Aspecto avaliado com nota de 1 (péssimo) a 5 (ótimo). */
export interface AspectoNota {
  id: string;
  nome: string;
  /** Critério objetivo de cada nota, para padronizar a avaliação. */
  criterios: Record<Nota, string>;
  /** Depreciação em % aplicada para cada nota (nota 5 normalmente 0). */
  depreciacao: Record<Nota, number>;
}

/** Verificação de sim/não. */
export interface Verificacao {
  id: string;
  pergunta: string;
  /** Resposta que indica problema (ex.: true para "Possui peça trocada?"). */
  respostaProblema: boolean;
  /** Depreciação em % quando há problema. */
  depreciacao: number;
  /** Quando há problema, a loja não deve comprar o aparelho. */
  impedeCompra: boolean;
  observacao?: string;
}

export interface RegrasPreco {
  /** Margem de lucro da loja sobre o valor de revenda, em %. */
  margemLucro: number;
  /** Custo fixo de preparação/garantia por aparelho, em reais. */
  custoFixo: number;
  /** Teto da soma das depreciações, em %. */
  depreciacaoMaxima: number;
  /** A oferta é arredondada para baixo neste múltiplo, em reais. */
  arredondamento: number;
  /** Abaixo deste valor, a compra não é recomendada, em reais. */
  ofertaMinima: number;
}

/** Dados exibidos na proposta entregue ao cliente. */
export interface DadosLoja {
  nome: string;
  cnpj?: string;
  telefone?: string;
  endereco?: string;
  /** Por quantos dias a proposta é válida. */
  validadeDias: number;
  termos: string;
}

export interface ConfiguracaoAvaliacao {
  aspectos: AspectoNota[];
  verificacoes: Verificacao[];
  regras: RegrasPreco;
  /** Opcional para manter compatibilidade com configurações antigas. */
  loja?: DadosLoja;
}

export interface RespostasAvaliacao {
  notas: Partial<Record<string, Nota>>;
  verificacoes: Partial<Record<string, boolean>>;
}
