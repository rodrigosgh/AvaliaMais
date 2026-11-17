import { describe, expect, it } from "vitest";
import { AvaliacaoIncompletaError, calcularAvaliacao } from "./calculo";
import { CONFIGURACAO_PADRAO } from "./configuracao-padrao";
import type { Nota, RespostasAvaliacao } from "./tipos";

const config = CONFIGURACAO_PADRAO;

function respostas(
  nota: Nota = 5,
  ajustes: Partial<RespostasAvaliacao> = {},
): RespostasAvaliacao {
  return {
    notas: {
      ...Object.fromEntries(config.aspectos.map((a) => [a.id, nota])),
      ...ajustes.notas,
    },
    verificacoes: {
      "bloqueio-conta": false,
      "peca-paralela": false,
      acessorios: true,
      ...ajustes.verificacoes,
    },
  };
}

describe("calcularAvaliacao", () => {
  it("aparelho perfeito: sem depreciação, aplica margem e custo fixo", () => {
    const r = calcularAvaliacao(2000, respostas(5), config);
    expect(r.status).toBe("aprovada");
    expect(r.itens).toEqual([]);
    expect(r.valorRevenda).toBe(2000);
    // 2000 × 0,70 − 50 = 1350
    expect(r.oferta).toBe(1350);
    expect(r.lucroEstimado).toBe(600);
  });

  it("soma as depreciações de cada aspecto conforme a nota", () => {
    const r = calcularAvaliacao(
      2000,
      respostas(5, { notas: { tela: 3, bateria: 2 } }),
      config,
    );
    // tela 3 = 12%, bateria 2 = 8% → 20%
    expect(r.depreciacaoAplicada).toBe(20);
    expect(r.valorRevenda).toBe(1600);
    // 1600 × 0,70 − 50 = 1070
    expect(r.oferta).toBe(1070);
  });

  it("arredonda a oferta para baixo no múltiplo configurado", () => {
    const r = calcularAvaliacao(1999, respostas(5), config);
    // 1999 × 0,70 − 50 = 1349,3 → 1340
    expect(r.oferta).toBe(1340);
  });

  it("aplica o teto de depreciação", () => {
    const r = calcularAvaliacao(5000, respostas(1), config);
    expect(r.depreciacaoBruta).toBeGreaterThan(80);
    expect(r.depreciacaoAplicada).toBe(80);
    expect(r.valorRevenda).toBe(1000);
    expect(r.oferta).toBe(650);
  });

  it("verificações de sim/não depreciam quando indicam problema", () => {
    const r = calcularAvaliacao(
      2000,
      respostas(5, { verificacoes: { "peca-paralela": true, acessorios: false } }),
      config,
    );
    expect(r.depreciacaoAplicada).toBe(13);
    expect(r.itens.map((i) => i.id)).toEqual(["peca-paralela", "acessorios"]);
  });

  it("aparelho bloqueado em conta impede a compra", () => {
    const r = calcularAvaliacao(
      3000,
      respostas(5, { verificacoes: { "bloqueio-conta": true } }),
      config,
    );
    expect(r.status).toBe("bloqueada");
    expect(r.oferta).toBe(0);
    expect(r.motivosBloqueio).toHaveLength(1);
  });

  it("sinaliza oferta abaixo do mínimo", () => {
    const r = calcularAvaliacao(300, respostas(5), config);
    // 300 × 0,70 − 50 = 160 ≥ 100 → aprovada
    expect(r.status).toBe("aprovada");
    const baixo = calcularAvaliacao(200, respostas(5), config);
    // 200 × 0,70 − 50 = 90 < 100
    expect(baixo.status).toBe("abaixo-do-minimo");
  });

  it("não sofre com erros de ponto flutuante", () => {
    // 1450 × 0,88 = 1276 → × 0,7 = 893,20 − 50 = 843,20 → 840
    const r = calcularAvaliacao(1450, respostas(5, { notas: { tela: 3 } }), config);
    expect(r.valorRevenda).toBe(1276);
    expect(r.oferta).toBe(840);
    // Casos em que a conta em ponto flutuante cairia logo abaixo do múltiplo
    for (const [preco, margem, esperado] of [
      [1000, 30, 650],
      [2100, 30, 1420],
      [1700, 15, 1390],
      [3300, 35, 2090],
    ] as const) {
      const c = { ...config, regras: { ...config.regras, margemLucro: margem } };
      expect(calcularAvaliacao(preco, respostas(5), c).oferta).toBe(esperado);
    }
  });

  it("nunca gera oferta negativa", () => {
    const r = calcularAvaliacao(50, respostas(1), config);
    expect(r.oferta).toBe(0);
  });

  it("exige que todos os itens sejam avaliados", () => {
    const incompleta: RespostasAvaliacao = { notas: { tela: 5 }, verificacoes: {} };
    expect(() => calcularAvaliacao(2000, incompleta, config)).toThrow(
      AvaliacaoIncompletaError,
    );
  });

  it("rejeita preço base inválido", () => {
    expect(() => calcularAvaliacao(0, respostas(5), config)).toThrow(RangeError);
    expect(() => calcularAvaliacao(NaN, respostas(5), config)).toThrow(RangeError);
  });
});
