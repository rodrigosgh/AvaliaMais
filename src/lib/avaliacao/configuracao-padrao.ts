import type { ConfiguracaoAvaliacao, DadosLoja } from "./tipos";

export const LOJA_PADRAO: DadosLoja = {
  nome: "Nome da sua loja",
  validadeDias: 3,
  termos:
    "Valor válido para o aparelho nas condições descritas nesta proposta, sujeito a nova " +
    "análise caso sejam identificadas divergências. O pagamento é realizado após a " +
    "conferência final, a remoção de contas e senhas do aparelho e a assinatura do termo " +
    "de venda. O cliente declara ser o legítimo proprietário do aparelho e que ele não é " +
    "produto de roubo, furto ou fraude.",
};

/**
 * Configuração padrão de depreciação. Valores iniciais sugeridos,
 * ajustáveis pelo painel de configurações.
 */
export const CONFIGURACAO_PADRAO: ConfiguracaoAvaliacao = {
  aspectos: [
    {
      id: "tela",
      nome: "Tela",
      criterios: {
        1: "Quebrada, manchas, linhas ou touch falhando",
        2: "Trincas pequenas ou manchas leves no display",
        3: "Riscos visíveis com a tela acesa",
        4: "Riscos leves, só visíveis com a tela apagada",
        5: "Sem marcas, display perfeito",
      },
      depreciacao: { 1: 35, 2: 22, 3: 12, 4: 4, 5: 0 },
    },
    {
      id: "laterais",
      nome: "Carcaça / laterais",
      criterios: {
        1: "Amassada, empenada ou com partes soltas",
        2: "Batidas fortes e descascados",
        3: "Várias marcas de uso",
        4: "Poucas marcas leves",
        5: "Sem marcas",
      },
      depreciacao: { 1: 15, 2: 9, 3: 5, 4: 2, 5: 0 },
    },
    {
      id: "traseira",
      nome: "Traseira",
      criterios: {
        1: "Vidro ou tampa quebrada",
        2: "Trincas pequenas",
        3: "Riscos visíveis",
        4: "Riscos leves",
        5: "Sem marcas",
      },
      depreciacao: { 1: 12, 2: 8, 3: 4, 4: 1, 5: 0 },
    },
    {
      id: "camera-traseira",
      nome: "Câmera traseira",
      criterios: {
        1: "Não funciona ou lente quebrada",
        2: "Foco falhando, manchas na imagem",
        3: "Funciona, com risco na lente",
        4: "Funciona bem, marca leve na lente",
        5: "Perfeita em todas as lentes",
      },
      depreciacao: { 1: 18, 2: 11, 3: 5, 4: 1, 5: 0 },
    },
    {
      id: "camera-frontal",
      nome: "Câmera frontal",
      criterios: {
        1: "Não funciona",
        2: "Imagem com manchas ou falhas",
        3: "Funciona com pequenos defeitos",
        4: "Funciona bem",
        5: "Perfeita",
      },
      depreciacao: { 1: 8, 2: 5, 3: 3, 4: 1, 5: 0 },
    },
    {
      id: "biometria",
      nome: "Biometria (digital / Face ID)",
      criterios: {
        1: "Não funciona",
        2: "Falha na maioria das tentativas",
        3: "Falha com frequência",
        4: "Falha raramente",
        5: "Funciona perfeitamente",
      },
      depreciacao: { 1: 12, 2: 8, 3: 4, 4: 1, 5: 0 },
    },
    {
      id: "bateria",
      nome: "Saúde da bateria",
      criterios: {
        1: "Abaixo de 70% ou estufada",
        2: "Entre 70% e 79%",
        3: "Entre 80% e 84%",
        4: "Entre 85% e 89%",
        5: "90% ou mais",
      },
      depreciacao: { 1: 12, 2: 8, 3: 5, 4: 2, 5: 0 },
    },
    {
      id: "botoes",
      nome: "Botões",
      criterios: {
        1: "Algum botão não funciona",
        2: "Botão falhando com frequência",
        3: "Botão duro ou com falha ocasional",
        4: "Funcionam, com pequena folga",
        5: "Todos perfeitos",
      },
      depreciacao: { 1: 6, 2: 4, 3: 2, 4: 1, 5: 0 },
    },
    {
      id: "audio",
      nome: "Alto-falante e microfone",
      criterios: {
        1: "Sem som ou microfone mudo",
        2: "Som chiando ou muito baixo",
        3: "Pequena distorção",
        4: "Funcionam bem",
        5: "Perfeitos",
      },
      depreciacao: { 1: 8, 2: 5, 3: 3, 4: 1, 5: 0 },
    },
    {
      id: "conectividade",
      nome: "Conectividade (Wi-Fi, Bluetooth, chip)",
      criterios: {
        1: "Não reconhece chip ou sem Wi-Fi",
        2: "Sinal cai com frequência",
        3: "Sinal fraco às vezes",
        4: "Funciona bem",
        5: "Perfeita",
      },
      depreciacao: { 1: 15, 2: 9, 3: 4, 4: 1, 5: 0 },
    },
    {
      id: "conector",
      nome: "Conector de carga",
      criterios: {
        1: "Não carrega",
        2: "Carrega só em certa posição",
        3: "Cabo com folga",
        4: "Funciona, com leve folga",
        5: "Perfeito",
      },
      depreciacao: { 1: 7, 2: 5, 3: 3, 4: 1, 5: 0 },
    },
  ],
  verificacoes: [
    {
      id: "bloqueio-conta",
      pergunta: "Está bloqueado em conta (iCloud / Google)?",
      respostaProblema: true,
      depreciacao: 0,
      impedeCompra: true,
      observacao: "Aparelho bloqueado em conta não pode ser revendido.",
    },
    {
      id: "peca-paralela",
      pergunta: "Possui peça trocada fora da assistência autorizada?",
      respostaProblema: true,
      depreciacao: 10,
      impedeCompra: false,
    },
    {
      id: "acessorios",
      pergunta: "Acompanha caixa e carregador?",
      respostaProblema: false,
      depreciacao: 3,
      impedeCompra: false,
    },
  ],
  regras: {
    margemLucro: 30,
    custoFixo: 50,
    depreciacaoMaxima: 80,
    arredondamento: 10,
    ofertaMinima: 100,
  },
  loja: LOJA_PADRAO,
};
