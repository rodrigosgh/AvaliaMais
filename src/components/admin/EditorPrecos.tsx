"use client";

import { useMemo, useState, useTransition } from "react";
import {
  adicionarModelo,
  definirModeloAtivo,
  salvarPrecos,
  usarPrecoReferencia,
} from "@/app/admin/acoes";
import {
  adicionarModeloGlobal,
  definirModeloGlobalAtivo,
  salvarPrecosGlobais,
} from "@/app/plataforma/acoes";
import type { Modelo } from "@/lib/catalogo/tipos";
import { formatarArmazenamento, formatarMoeda, normalizarBusca } from "@/lib/formatar";
import {
  Aviso,
  BOTAO_PRIMARIO,
  BOTAO_SECUNDARIO,
  CAMPO,
  CampoNumero,
  Secao,
  type Mensagem,
} from "./ui";

const chave = (modeloId: string, gb: number) => `${modeloId}:${gb}`;

/**
 * escopo "loja": preços praticados pela loja (ajuste sobre a referência
 * global) e modelos próprios. escopo "plataforma": catálogo global.
 */
export function EditorPrecos({
  modelos,
  escopo = "loja",
}: {
  modelos: Modelo[];
  escopo?: "loja" | "plataforma";
}) {
  const plataforma = escopo === "plataforma";
  const [busca, setBusca] = useState("");
  const [precos, setPrecos] = useState<Record<string, number>>({});
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [pendente, iniciar] = useTransition();

  const originais = useMemo(() => {
    const mapa: Record<string, number> = {};
    for (const m of modelos) for (const v of m.variantes) mapa[chave(m.id, v.armazenamentoGb)] = v.precoBase;
    return mapa;
  }, [modelos]);

  const alteracoes = Object.entries(precos).filter(([k, v]) => v !== originais[k]);

  const filtrados = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    return termo
      ? modelos.filter((m) => normalizarBusca(`${m.marca} ${m.nome}`).includes(termo))
      : modelos;
  }, [modelos, busca]);

  function salvar() {
    const lista = alteracoes.map(([k, precoBase]) => {
      const separador = k.lastIndexOf(":");
      return {
        modeloId: k.slice(0, separador),
        armazenamentoGb: Number(k.slice(separador + 1)),
        precoBase,
      };
    });
    if (lista.some((p) => !Number.isFinite(p.precoBase) || p.precoBase <= 0)) {
      setMensagem({ tipo: "erro", texto: "Todos os preços devem ser maiores que zero." });
      return;
    }
    iniciar(async () => {
      const r = plataforma ? await salvarPrecosGlobais(lista) : await salvarPrecos(lista);
      if (r.ok) setPrecos({});
      setMensagem(r.ok ? { tipo: "sucesso", texto: r.mensagem } : { tipo: "erro", texto: r.erro });
    });
  }

  function alternarAtivo(modelo: Modelo) {
    iniciar(async () => {
      const r = plataforma
        ? await definirModeloGlobalAtivo(modelo.id, !modelo.ativo)
        : await definirModeloAtivo(modelo.id, !modelo.ativo);
      setMensagem(r.ok ? { tipo: "sucesso", texto: r.mensagem } : { tipo: "erro", texto: r.erro });
    });
  }

  function restaurarReferencia(modelo: Modelo) {
    iniciar(async () => {
      const r = await usarPrecoReferencia(modelo.id);
      if (r.ok) setPrecos({});
      setMensagem(r.ok ? { tipo: "sucesso", texto: r.mensagem } : { tipo: "erro", texto: r.erro });
    });
  }

  return (
    <div className="space-y-6">
      <NovoModelo
        marcas={[...new Set(modelos.map((m) => m.marca))]}
        onMensagem={setMensagem}
        plataforma={plataforma}
      />

      <Secao
        titulo={plataforma ? "Preço de referência por modelo" : "Preço base por modelo"}
        descricao={
          plataforma
            ? "Valor sugerido do seminovo em estado perfeito. Vale para todas as lojas que não definiram o próprio preço. Modelos desativados saem do catálogo de todas as lojas."
            : "Valor de revenda do seminovo em estado perfeito. O catálogo vem pronto com preços de referência; ajuste para a realidade da sua loja. Modelos desativados não aparecem na avaliação."
        }
      >
        <input
          type="search"
          value={busca}
          onChange={(e) => setBusca(e.target.value)}
          placeholder="Buscar modelo"
          maxLength={60}
          className={CAMPO}
        />
        <ul className="mt-4 divide-y divide-zinc-200 dark:divide-zinc-800">
          {filtrados.map((m) => (
            <li key={m.id} className={`flex flex-wrap items-center gap-3 py-3 ${m.ativo ? "" : "opacity-50"}`}>
              <div className="min-w-48 flex-1">
                <span className="block font-semibold">
                  {m.nome}
                  {m.proprio && (
                    <span className="ml-2 rounded-full bg-amber-100 px-2 py-0.5 align-middle text-[11px] font-medium text-amber-900 dark:bg-amber-900/40 dark:text-amber-200">
                      Modelo da loja
                    </span>
                  )}
                </span>
                <span className="text-xs text-zinc-500">
                  {m.marca} · {m.anoLancamento}
                </span>
                {!plataforma && m.variantes.some((v) => v.ajustado) && (
                  <button
                    type="button"
                    disabled={pendente}
                    onClick={() => restaurarReferencia(m)}
                    className="block text-xs font-medium text-amber-700 hover:underline disabled:opacity-50 dark:text-amber-400"
                  >
                    Usar preços de referência
                  </button>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {m.variantes.map((v) => {
                  const k = chave(m.id, v.armazenamentoGb);
                  const valor = precos[k] ?? v.precoBase;
                  const mudou = valor !== v.precoBase;
                  return (
                    <label key={k} className={`w-36 rounded-lg p-1 ${mudou ? "bg-amber-100 dark:bg-amber-900/40" : ""}`}>
                      <span className="block px-1 text-xs text-zinc-500">
                        {formatarArmazenamento(v.armazenamentoGb)}
                        {!plataforma && v.ajustado && (
                          <span title="Preço de referência da plataforma"> · ref. {formatarMoeda(v.precoReferencia)}</span>
                        )}
                      </span>
                      <CampoNumero
                        rotulo={`Preço ${m.nome} ${formatarArmazenamento(v.armazenamentoGb)}`}
                        valor={valor}
                        prefixo="R$"
                        passo={50}
                        onChange={(novo) => setPrecos((p) => ({ ...p, [k]: novo }))}
                      />
                    </label>
                  );
                })}
              </div>
              <button type="button" className={BOTAO_SECUNDARIO} disabled={pendente} onClick={() => alternarAtivo(m)}>
                {m.ativo ? "Desativar" : "Ativar"}
              </button>
            </li>
          ))}
        </ul>
      </Secao>

      <div className="sticky bottom-[var(--nav-inferior)] z-20 space-y-3 border-t border-zinc-200 bg-background py-4 dark:border-zinc-800">
        <Aviso mensagem={mensagem} />
        <div className="flex items-center justify-between gap-3">
          <button type="button" className={BOTAO_SECUNDARIO} disabled={alteracoes.length === 0 || pendente} onClick={() => setPrecos({})}>
            Descartar
          </button>
          <button type="button" className={BOTAO_PRIMARIO} disabled={alteracoes.length === 0 || pendente} onClick={salvar}>
            {pendente ? "Salvando…" : `Salvar ${alteracoes.length || ""} ${alteracoes.length === 1 ? "preço" : "preços"}`}
          </button>
        </div>
      </div>
    </div>
  );
}

interface LinhaVariante {
  armazenamentoGb: number;
  precoBase: number;
}

function NovoModelo({
  marcas,
  onMensagem,
  plataforma,
}: {
  marcas: string[];
  onMensagem: (m: Mensagem) => void;
  plataforma: boolean;
}) {
  const [aberto, setAberto] = useState(false);
  const [marca, setMarca] = useState("");
  const [nome, setNome] = useState("");
  const [ano, setAno] = useState(new Date().getFullYear());
  const [variantes, setVariantes] = useState<LinhaVariante[]>([{ armazenamentoGb: 128, precoBase: NaN }]);
  const [pendente, iniciar] = useTransition();

  function limpar() {
    setMarca("");
    setNome("");
    setVariantes([{ armazenamentoGb: 128, precoBase: NaN }]);
    setAberto(false);
  }

  function enviar() {
    iniciar(async () => {
      const entrada = { marca, nome, anoLancamento: ano, variantes };
      const r = plataforma ? await adicionarModeloGlobal(entrada) : await adicionarModelo(entrada);
      if (r.ok) limpar();
      onMensagem(r.ok ? { tipo: "sucesso", texto: r.mensagem } : { tipo: "erro", texto: r.erro });
    });
  }

  if (!aberto) {
    return (
      <button type="button" className={BOTAO_SECUNDARIO} onClick={() => setAberto(true)}>
        {plataforma ? "+ Adicionar modelo ao catálogo global" : "+ Adicionar modelo próprio da loja"}
      </button>
    );
  }

  return (
    <Secao
      titulo={plataforma ? "Novo modelo no catálogo global" : "Novo modelo da loja"}
      descricao={
        plataforma
          ? "Fica disponível para todas as lojas, com este preço como referência."
          : "Fica disponível só para a sua loja. Modelos populares costumam chegar ao catálogo global pela plataforma."
      }
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_2fr_8rem]">
        <label className="block text-sm font-medium">
          Marca
          <input list="marcas" value={marca} maxLength={40} onChange={(e) => setMarca(e.target.value)} className={`${CAMPO} mt-1`} />
          <datalist id="marcas">
            {marcas.map((m) => (
              <option key={m} value={m} />
            ))}
          </datalist>
        </label>
        <label className="block text-sm font-medium">
          Modelo
          <input value={nome} maxLength={80} placeholder="Ex.: Galaxy S26" onChange={(e) => setNome(e.target.value)} className={`${CAMPO} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          Lançamento
          <input type="number" value={ano} onChange={(e) => setAno(Number(e.target.value))} className={`${CAMPO} mt-1`} />
        </label>
      </div>

      <p className="mt-4 text-sm font-medium">Armazenamentos e preço base</p>
      <ul className="mt-2 space-y-2">
        {variantes.map((v, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2">
            <CampoNumero
              className="w-36"
              rotulo="Armazenamento"
              valor={v.armazenamentoGb}
              sufixo="GB"
              passo={64}
              onChange={(gb) => setVariantes((vs) => vs.map((x, j) => (j === i ? { ...x, armazenamentoGb: gb } : x)))}
            />
            <CampoNumero
              className="w-40"
              rotulo="Preço base"
              valor={v.precoBase}
              prefixo="R$"
              passo={50}
              onChange={(preco) => setVariantes((vs) => vs.map((x, j) => (j === i ? { ...x, precoBase: preco } : x)))}
            />
            {variantes.length > 1 && (
              <button type="button" className="text-sm text-red-600" onClick={() => setVariantes((vs) => vs.filter((_, j) => j !== i))}>
                Remover
              </button>
            )}
          </li>
        ))}
      </ul>
      <button
        type="button"
        className="mt-2 text-sm font-medium text-amber-700 hover:underline dark:text-amber-400"
        onClick={() => setVariantes((vs) => [...vs, { armazenamentoGb: 256, precoBase: NaN }])}
      >
        + Outro armazenamento
      </button>

      <div className="mt-5 flex justify-end gap-2">
        <button type="button" className={BOTAO_SECUNDARIO} onClick={limpar} disabled={pendente}>
          Cancelar
        </button>
        <button type="button" className={BOTAO_PRIMARIO} onClick={enviar} disabled={pendente}>
          {pendente ? "Adicionando…" : "Adicionar modelo"}
        </button>
      </div>
    </Secao>
  );
}
