"use client";

import { useState } from "react";
import type { Marca, Modelo, Variante } from "@/lib/catalogo/tipos";
import { formatarArmazenamento, formatarMoeda } from "@/lib/formatar";
import { SeletorModelo } from "./SeletorModelo";

interface Props {
  modelos: Modelo[];
  marcas: Marca[];
}

interface Selecao {
  modelo: Modelo;
  variante: Variante;
}

export function FluxoAvaliacao({ modelos, marcas }: Props) {
  const [selecao, setSelecao] = useState<Selecao | null>(null);

  if (!selecao) {
    return (
      <SeletorModelo
        modelos={modelos}
        marcas={marcas}
        onSelecionar={(modelo, variante) => setSelecao({ modelo, variante })}
      />
    );
  }

  const { modelo, variante } = selecao;
  return (
    <div className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
      <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
        Aparelho selecionado
      </span>
      <h2 className="mt-1 text-2xl font-bold">
        {modelo.marca} {modelo.nome} ·{" "}
        {formatarArmazenamento(variante.armazenamentoGb)}
      </h2>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        Preço base (seminovo perfeito): {formatarMoeda(variante.precoBase)}
      </p>
      <p className="mt-6 rounded-xl bg-amber-50 p-4 text-sm text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
        A avaliação dos aspectos do aparelho será adicionada na próxima etapa.
      </p>
      <button
        type="button"
        onClick={() => setSelecao(null)}
        className="mt-6 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
      >
        ← Trocar modelo
      </button>
    </div>
  );
}
