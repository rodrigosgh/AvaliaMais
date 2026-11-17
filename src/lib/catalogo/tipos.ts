export type Marca = "Apple" | "Samsung" | "Motorola" | "Xiaomi";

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
  marca: Marca;
  nome: string;
  anoLancamento: number;
  variantes: Variante[];
}
