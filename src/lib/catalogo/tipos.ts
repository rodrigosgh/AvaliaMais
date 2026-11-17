export interface Variante {
  /** Armazenamento em GB. */
  armazenamentoGb: number;
  /**
   * Preço base em reais: valor de revenda do aparelho seminovo
   * em estado perfeito (nota 5 em todos os aspectos).
   */
  precoBase: number;
}

export interface Modelo {
  id: string;
  marca: string;
  nome: string;
  anoLancamento: number;
  ativo: boolean;
  variantes: Variante[];
}

/** Gera o identificador de um modelo a partir da marca e do nome. */
export function gerarIdModelo(marca: string, nome: string): string {
  return `${marca}-${nome}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "")
    .slice(0, 80);
}
