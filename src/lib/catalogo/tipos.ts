export interface Variante {
  /** Armazenamento em GB. */
  armazenamentoGb: number;
  /**
   * Preço base em reais praticado pela loja: valor de revenda do aparelho
   * seminovo em estado perfeito (nota 5 em todos os aspectos).
   */
  precoBase: number;
  /** Preço de referência do catálogo global (igual a precoBase em modelos próprios). */
  precoReferencia: number;
  /** A loja definiu um preço diferente da referência. */
  ajustado: boolean;
}

export interface Modelo {
  id: string;
  marca: string;
  nome: string;
  anoLancamento: number;
  /** Disponível para avaliação nesta loja. */
  ativo: boolean;
  /** Cadastrado pela própria loja (fora do catálogo global). */
  proprio: boolean;
  variantes: Variante[];
}

function slug(texto: string): string {
  return texto
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}

/** Gera o identificador de um modelo do catálogo global. */
export function gerarIdModelo(marca: string, nome: string): string {
  return slug(`${marca}-${nome}`).slice(0, 80);
}

/**
 * Identificador de um modelo próprio da loja: prefixo da loja evita
 * conflito com o catálogo global e com modelos de outras lojas.
 */
export function gerarIdModeloLoja(lojaId: string, marca: string, nome: string): string {
  const base = slug(`${marca}-${nome}`);
  if (!base) return "";
  return `l${lojaId.replace(/-/g, "").slice(0, 8)}-${base}`.slice(0, 80);
}
