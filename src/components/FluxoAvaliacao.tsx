"use client";

import { useState } from "react";
import { calcularAvaliacao } from "@/lib/avaliacao/calculo";
import type {
  ConfiguracaoAvaliacao,
  RespostasAvaliacao,
} from "@/lib/avaliacao/tipos";
import type { Modelo, Variante } from "@/lib/catalogo/tipos";
import { formatarArmazenamento, formatarMoeda } from "@/lib/formatar";
import { FormularioAvaliacao } from "./FormularioAvaliacao";
import { RegistroAvaliacao } from "./RegistroAvaliacao";
import { ResultadoAvaliacao } from "./ResultadoAvaliacao";
import { SeletorModelo } from "./SeletorModelo";

interface Props {
  modelos: Modelo[];
  marcas: string[];
  config: ConfiguracaoAvaliacao;
}

interface Selecao {
  modelo: Modelo;
  variante: Variante;
}

type Passo = "modelo" | "avaliacao" | "resultado";

const PASSOS: { id: Passo; nome: string }[] = [
  { id: "modelo", nome: "Modelo" },
  { id: "avaliacao", nome: "Avaliação" },
  { id: "resultado", nome: "Resultado" },
];

const RESPOSTAS_VAZIAS: RespostasAvaliacao = { notas: {}, verificacoes: {} };

export function FluxoAvaliacao({ modelos, marcas, config }: Props) {
  const [passo, setPasso] = useState<Passo>("modelo");
  const [selecao, setSelecao] = useState<Selecao | null>(null);
  const [respostas, setRespostas] = useState<RespostasAvaliacao>(RESPOSTAS_VAZIAS);

  const irPara = (novo: Passo) => {
    setPasso(novo);
    window.scrollTo({ top: 0 });
  };

  const reiniciar = () => {
    setSelecao(null);
    setRespostas(RESPOSTAS_VAZIAS);
    irPara("modelo");
  };

  const indiceAtual = PASSOS.findIndex((p) => p.id === passo);

  return (
    <div>
      <ol className="mb-6 flex gap-2 text-sm">
        {PASSOS.map((p, i) => (
          <li
            key={p.id}
            className={`flex-1 rounded-full px-3 py-1.5 text-center font-medium ${
              i <= indiceAtual
                ? "bg-emerald-600 text-white"
                : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800"
            }`}
          >
            {i + 1}. {p.nome}
          </li>
        ))}
      </ol>

      {passo === "modelo" && (
        <SeletorModelo
          modelos={modelos}
          marcas={marcas}
          onSelecionar={(modelo, variante) => {
            setSelecao({ modelo, variante });
            irPara("avaliacao");
          }}
        />
      )}

      {passo !== "modelo" && selecao && (
        <>
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-zinc-100 p-4 dark:bg-zinc-900">
            <div>
              <span className="block font-semibold">
                {selecao.modelo.marca} {selecao.modelo.nome} ·{" "}
                {formatarArmazenamento(selecao.variante.armazenamentoGb)}
              </span>
              <span className="text-sm text-zinc-600 dark:text-zinc-400">
                Preço base: {formatarMoeda(selecao.variante.precoBase)}
              </span>
            </div>
            <button
              type="button"
              onClick={() => irPara(passo === "resultado" ? "avaliacao" : "modelo")}
              className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
            >
              ← {passo === "resultado" ? "Editar avaliação" : "Trocar modelo"}
            </button>
          </div>

          {passo === "avaliacao" && (
            <FormularioAvaliacao
              config={config}
              respostas={respostas}
              onChange={setRespostas}
              onConcluir={() => irPara("resultado")}
            />
          )}

          {passo === "resultado" && (
            <>
              <ResultadoAvaliacao
                resultado={calcularAvaliacao(
                  selecao.variante.precoBase,
                  respostas,
                  config,
                )}
                regras={config.regras}
              />
              <div className="mt-6">
                <RegistroAvaliacao
                  modeloId={selecao.modelo.id}
                  armazenamentoGb={selecao.variante.armazenamentoGb}
                  respostas={respostas}
                />
              </div>
              <button
                type="button"
                onClick={() => {
                  if (confirm("Descartar esta avaliação sem registrar?")) reiniciar();
                }}
                className="mt-3 w-full rounded-xl py-3 text-sm font-medium text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
              >
                Descartar e começar outra
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
