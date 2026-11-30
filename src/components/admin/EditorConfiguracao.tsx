"use client";

import { useState, useTransition } from "react";
import { salvarConfiguracao } from "@/app/admin/acoes";
import { salvarConfiguracaoDaLoja } from "@/app/plataforma/acoes";
import { CONFIGURACAO_PADRAO, LOJA_PADRAO } from "@/lib/avaliacao/configuracao-padrao";
import { esquemaConfiguracao, primeiroErro } from "@/lib/avaliacao/esquema";
import {
  NOTAS,
  ROTULO_NOTA,
  type AspectoNota,
  type ConfiguracaoAvaliacao,
  type DadosLoja,
  type RegrasPreco,
  type Verificacao,
} from "@/lib/avaliacao/tipos";
import {
  Aviso,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  CAMPO,
  CampoNumero,
  Secao,
  type Mensagem,
} from "./ui";

function novoId(prefixo: string) {
  return `${prefixo}-${Math.random().toString(36).slice(2, 8)}`;
}

const CAMPOS_REGRAS: {
  chave: keyof RegrasPreco;
  rotulo: string;
  ajuda: string;
  sufixo?: string;
  prefixo?: string;
  passo: number;
}[] = [
  { chave: "margemLucro", rotulo: "Margem de lucro", ajuda: "Percentual retido sobre o valor de revenda.", sufixo: "%", passo: 1 },
  { chave: "custoFixo", rotulo: "Custo de preparação", ajuda: "Limpeza, testes e garantia por aparelho.", prefixo: "R$", passo: 10 },
  { chave: "depreciacaoMaxima", rotulo: "Teto de depreciação", ajuda: "Limite da soma das depreciações.", sufixo: "%", passo: 1 },
  { chave: "arredondamento", rotulo: "Arredondar oferta para baixo em", ajuda: "Ex.: 10 → R$ 1.347 vira R$ 1.340.", prefixo: "R$", passo: 5 },
  { chave: "ofertaMinima", rotulo: "Oferta mínima", ajuda: "Abaixo disso, a compra não é recomendada.", prefixo: "R$", passo: 10 },
];

/** Sem lojaId: loja do administrador. Com lojaId: edição pela plataforma. */
export function EditorConfiguracao({
  inicial,
  lojaId,
}: {
  inicial: ConfiguracaoAvaliacao;
  lojaId?: string;
}) {
  const [config, setConfig] = useState(inicial);
  const [salvo, setSalvo] = useState(inicial);
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [salvando, iniciarSalvamento] = useTransition();

  const alterado = JSON.stringify(config) !== JSON.stringify(salvo);

  const atualizarAspecto = (i: number, aspecto: AspectoNota) =>
    setConfig((c) => ({ ...c, aspectos: c.aspectos.map((a, j) => (j === i ? aspecto : a)) }));

  const atualizarVerificacao = (i: number, v: Verificacao) =>
    setConfig((c) => ({ ...c, verificacoes: c.verificacoes.map((x, j) => (j === i ? v : x)) }));

  const mover = (i: number, direcao: -1 | 1) =>
    setConfig((c) => {
      const destino = i + direcao;
      if (destino < 0 || destino >= c.aspectos.length) return c;
      const aspectos = [...c.aspectos];
      [aspectos[i], aspectos[destino]] = [aspectos[destino], aspectos[i]];
      return { ...c, aspectos };
    });

  function salvar() {
    const validacao = esquemaConfiguracao.safeParse(config);
    if (!validacao.success) {
      setMensagem({ tipo: "erro", texto: primeiroErro(validacao.error) });
      return;
    }
    iniciarSalvamento(async () => {
      const resultado = lojaId
        ? await salvarConfiguracaoDaLoja(lojaId, validacao.data)
        : await salvarConfiguracao(validacao.data);
      if (resultado.ok) {
        setConfig(validacao.data);
        setSalvo(validacao.data);
        setMensagem({ tipo: "sucesso", texto: resultado.mensagem });
      } else {
        setMensagem({ tipo: "erro", texto: resultado.erro });
      }
    });
  }

  return (
    <div className="space-y-6">
      <Secao
        titulo="Regras de preço"
        descricao="Oferta = valor de revenda × (1 − margem) − custo de preparação."
      >
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {CAMPOS_REGRAS.map((campo) => (
            <label key={campo.chave} className="block">
              <span className="text-sm font-medium">{campo.rotulo}</span>
              <CampoNumero
                className="mt-1"
                rotulo={campo.rotulo}
                valor={config.regras[campo.chave]}
                sufixo={campo.sufixo}
                prefixo={campo.prefixo}
                passo={campo.passo}
                onChange={(valor) =>
                  setConfig((c) => ({ ...c, regras: { ...c.regras, [campo.chave]: valor } }))
                }
              />
              <span className="mt-1 block text-xs text-zinc-500">{campo.ajuda}</span>
            </label>
          ))}
        </div>
      </Secao>

      <Secao
        titulo="Aspectos avaliados"
        descricao="Para cada nota, defina o critério que o atendente vê e o percentual de depreciação."
        acao={
          <button
            type="button"
            className={BOTAO_SECUNDARIO}
            onClick={() =>
              setConfig((c) => ({
                ...c,
                aspectos: [
                  ...c.aspectos,
                  {
                    id: novoId("aspecto"),
                    nome: "Novo aspecto",
                    criterios: { 1: "Péssimo", 2: "Ruim", 3: "Regular", 4: "Bom", 5: "Ótimo" },
                    depreciacao: { 1: 10, 2: 6, 3: 3, 4: 1, 5: 0 },
                  },
                ],
              }))
            }
          >
            + Adicionar aspecto
          </button>
        }
      >
        <ul className="space-y-4">
          {config.aspectos.map((aspecto, i) => (
            <li key={aspecto.id} className="rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900">
              <div className="flex flex-wrap items-center gap-2">
                <input
                  aria-label="Nome do aspecto"
                  value={aspecto.nome}
                  maxLength={60}
                  onChange={(e) => atualizarAspecto(i, { ...aspecto, nome: e.target.value })}
                  className={`${CAMPO} max-w-sm flex-1 font-semibold`}
                />
                <div className="ml-auto flex gap-1">
                  <button type="button" onClick={() => mover(i, -1)} disabled={i === 0} className={BOTAO_SECUNDARIO} aria-label="Mover para cima">↑</button>
                  <button type="button" onClick={() => mover(i, 1)} disabled={i === config.aspectos.length - 1} className={BOTAO_SECUNDARIO} aria-label="Mover para baixo">↓</button>
                  <button
                    type="button"
                    className={`${BOTAO_SECUNDARIO} text-red-600`}
                    onClick={() => {
                      if (confirm(`Remover o aspecto "${aspecto.nome}"?`)) {
                        setConfig((c) => ({ ...c, aspectos: c.aspectos.filter((_, j) => j !== i) }));
                      }
                    }}
                  >
                    Remover
                  </button>
                </div>
              </div>

              <div className="mt-3 space-y-2">
                {NOTAS.map((nota) => (
                  <div
                    key={nota}
                    className="grid grid-cols-[1fr_7.5rem] items-center gap-2 rounded-lg border border-zinc-200 p-2 sm:grid-cols-[4.5rem_1fr_6.5rem] sm:border-0 sm:p-0 dark:border-zinc-800"
                  >
                    <span className="text-sm font-medium">
                      {nota} <span className="text-xs text-zinc-500">{ROTULO_NOTA[nota]}</span>
                    </span>
                    <input
                      aria-label={`Critério da nota ${nota}`}
                      value={aspecto.criterios[nota]}
                      maxLength={120}
                      onChange={(e) =>
                        atualizarAspecto(i, {
                          ...aspecto,
                          criterios: { ...aspecto.criterios, [nota]: e.target.value },
                        })
                      }
                      className={`${CAMPO} order-3 col-span-2 sm:order-none sm:col-span-1`}
                    />
                    <CampoNumero
                      className="order-2 sm:order-none"
                      rotulo={`Depreciação da nota ${nota}`}
                      valor={aspecto.depreciacao[nota]}
                      prefixo="−"
                      sufixo="%"
                      onChange={(valor) =>
                        atualizarAspecto(i, {
                          ...aspecto,
                          depreciacao: { ...aspecto.depreciacao, [nota]: valor },
                        })
                      }
                    />
                  </div>
                ))}
              </div>
            </li>
          ))}
        </ul>
      </Secao>

      <Secao
        titulo="Verificações (sim / não)"
        descricao="Perguntas que depreciam o aparelho ou impedem a compra."
        acao={
          <button
            type="button"
            className={BOTAO_SECUNDARIO}
            onClick={() =>
              setConfig((c) => ({
                ...c,
                verificacoes: [
                  ...c.verificacoes,
                  {
                    id: novoId("verificacao"),
                    pergunta: "Nova pergunta?",
                    respostaProblema: true,
                    depreciacao: 5,
                    impedeCompra: false,
                  },
                ],
              }))
            }
          >
            + Adicionar verificação
          </button>
        }
      >
        <ul className="space-y-4">
          {config.verificacoes.map((v, i) => (
            <li key={v.id} className="space-y-3 rounded-xl bg-zinc-50 p-4 dark:bg-zinc-900">
              <div className="flex flex-wrap gap-2">
                <input
                  aria-label="Pergunta"
                  value={v.pergunta}
                  maxLength={160}
                  onChange={(e) => atualizarVerificacao(i, { ...v, pergunta: e.target.value })}
                  className={`${CAMPO} flex-1 font-medium`}
                />
                <button
                  type="button"
                  className={`${BOTAO_SECUNDARIO} text-red-600`}
                  onClick={() => {
                    if (confirm(`Remover a verificação "${v.pergunta}"?`)) {
                      setConfig((c) => ({ ...c, verificacoes: c.verificacoes.filter((_, j) => j !== i) }));
                    }
                  }}
                >
                  Remover
                </button>
              </div>
              <div className="flex flex-wrap items-center gap-x-6 gap-y-3 text-sm">
                <label className="flex items-center gap-2">
                  Problema quando a resposta é
                  <select
                    value={v.respostaProblema ? "sim" : "nao"}
                    onChange={(e) => atualizarVerificacao(i, { ...v, respostaProblema: e.target.value === "sim" })}
                    className={`${CAMPO} w-auto`}
                  >
                    <option value="sim">Sim</option>
                    <option value="nao">Não</option>
                  </select>
                </label>
                <label className="flex items-center gap-2">
                  Depreciação
                  <CampoNumero
                    className="w-28"
                    rotulo="Depreciação"
                    valor={v.depreciacao}
                    prefixo="−"
                    sufixo="%"
                    onChange={(valor) => atualizarVerificacao(i, { ...v, depreciacao: valor })}
                  />
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={v.impedeCompra}
                    onChange={(e) => atualizarVerificacao(i, { ...v, impedeCompra: e.target.checked })}
                    className="h-4 w-4 accent-red-600"
                  />
                  Impede a compra
                </label>
              </div>
              {v.impedeCompra && (
                <input
                  aria-label="Motivo exibido"
                  placeholder="Motivo exibido ao atendente"
                  value={v.observacao ?? ""}
                  maxLength={200}
                  onChange={(e) => atualizarVerificacao(i, { ...v, observacao: e.target.value || undefined })}
                  className={CAMPO}
                />
              )}
            </li>
          ))}
        </ul>
      </Secao>

      <SecaoLoja
        loja={config.loja ?? LOJA_PADRAO}
        onChange={(loja) => setConfig((c) => ({ ...c, loja }))}
      />

      <div className="sticky bottom-[var(--nav-inferior)] z-20 space-y-3 border-t border-zinc-200 bg-background py-4 dark:border-zinc-800">
        <Aviso mensagem={mensagem} />
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            <button
              type="button"
              className={BOTAO_SECUNDARIO}
              disabled={!alterado || salvando}
              onClick={() => {
                setConfig(salvo);
                setMensagem(null);
              }}
            >
              Descartar alterações
            </button>
            <button
              type="button"
              className={BOTAO_SECUNDARIO}
              disabled={salvando}
              onClick={() => {
                if (confirm("Carregar os valores padrão? Nada é salvo até você clicar em Salvar.")) {
                  setConfig(CONFIGURACAO_PADRAO);
                }
              }}
            >
              Restaurar padrão
            </button>
          </div>
          <button type="button" className={BOTAO_PRIMARIO} disabled={!alterado || salvando} onClick={salvar}>
            {salvando ? "Salvando…" : "Salvar configurações"}
          </button>
        </div>
      </div>
    </div>
  );
}

function SecaoLoja({ loja, onChange }: { loja: DadosLoja; onChange: (loja: DadosLoja) => void }) {
  const campo = (chave: "nome" | "cnpj" | "telefone" | "endereco", rotulo: string, maximo: number, dica?: string) => (
    <label className="block text-sm font-medium">
      {rotulo}
      <input
        value={loja[chave] ?? ""}
        maxLength={maximo}
        placeholder={dica}
        onChange={(e) => onChange({ ...loja, [chave]: e.target.value })}
        className={`${CAMPO} mt-1`}
      />
    </label>
  );

  return (
    <Secao
      titulo="Dados da loja (proposta)"
      descricao="Aparecem no cabeçalho e nos termos da proposta entregue ao cliente."
    >
      <div className="grid gap-4 sm:grid-cols-2">
        {campo("nome", "Nome da loja", 80)}
        {campo("cnpj", "CNPJ (opcional)", 20, "00.000.000/0000-00")}
        {campo("telefone", "Telefone / WhatsApp (opcional)", 30, "(11) 91234-5678")}
        {campo("endereco", "Endereço (opcional)", 160, "Rua, número · Cidade/UF")}
        <label className="block text-sm font-medium">
          Validade da proposta
          <CampoNumero
            className="mt-1 w-40"
            rotulo="Validade da proposta em dias"
            valor={loja.validadeDias}
            sufixo="dias"
            passo={1}
            onChange={(validadeDias) => onChange({ ...loja, validadeDias })}
          />
        </label>
      </div>
      <label className="mt-4 block text-sm font-medium">
        Termos e condições
        <textarea
          value={loja.termos}
          maxLength={1200}
          rows={5}
          onChange={(e) => onChange({ ...loja, termos: e.target.value })}
          className={`${CAMPO} mt-1`}
        />
      </label>
    </Secao>
  );
}
