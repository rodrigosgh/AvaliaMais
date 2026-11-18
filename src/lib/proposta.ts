import { LOJA_PADRAO } from "./avaliacao/configuracao-padrao";
import { formatarTelefone } from "./avaliacao/cliente";
import { ROTULO_NOTA, type DadosLoja } from "./avaliacao/tipos";
import type { DetalheAvaliacao } from "./avaliacoes";
import { formatarMoeda, formatarNumeroAvaliacao } from "./formatar";

export interface LinhaCondicao {
  item: string;
  avaliacao: string;
  detalhe?: string;
  alerta?: boolean;
}

/**
 * Conteúdo da proposta entregue ao cliente. Usado tanto pela página HTML
 * quanto pelo PDF, para que os dois sejam sempre idênticos.
 * Não inclui preço base, margem, lucro nem percentuais de depreciação.
 */
export interface Proposta {
  numero: string;
  emitidaEm: string;
  validaAte: string;
  loja: DadosLoja;
  clienteNome?: string;
  clienteTelefone?: string;
  aparelho: string;
  imei?: string;
  condicao: LinhaCondicao[];
  oferta: string;
  bloqueada: boolean;
  motivos: string[];
  atendente: string;
  nomeArquivo: string;
}

const data = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

const DIA_MS = 24 * 60 * 60 * 1000;

export function montarProposta(a: DetalheAvaliacao, lojaAtual?: DadosLoja): Proposta {
  const loja = lojaAtual ?? a.configuracao?.loja ?? LOJA_PADRAO;
  const criada = new Date(a.criadoEm);
  const config = a.configuracao;

  const condicao: LinhaCondicao[] = [];
  for (const aspecto of config?.aspectos ?? []) {
    const nota = a.respostas.notas[aspecto.id];
    if (!nota) continue;
    condicao.push({
      item: aspecto.nome,
      avaliacao: `${nota}/5 · ${ROTULO_NOTA[nota]}`,
      detalhe: aspecto.criterios[nota],
      alerta: nota <= 2,
    });
  }
  for (const v of config?.verificacoes ?? []) {
    const resposta = a.respostas.verificacoes[v.id];
    if (resposta === undefined) continue;
    condicao.push({
      item: v.pergunta,
      avaliacao: resposta ? "Sim" : "Não",
      alerta: resposta === v.respostaProblema,
    });
  }

  const numero = formatarNumeroAvaliacao(a.numero);
  return {
    numero,
    emitidaEm: data.format(criada),
    validaAte: data.format(new Date(criada.getTime() + loja.validadeDias * DIA_MS)),
    loja,
    clienteNome: a.clienteNome ?? undefined,
    clienteTelefone: a.clienteTelefone ? formatarTelefone(a.clienteTelefone) : undefined,
    aparelho: a.aparelho,
    imei: a.imei ?? undefined,
    condicao,
    oferta: formatarMoeda(a.oferta),
    bloqueada: a.status === "bloqueada",
    motivos: a.resultado.motivosBloqueio ?? [],
    atendente: a.atendenteNome,
    nomeArquivo: `proposta-${numero.slice(1)}.pdf`,
  };
}
