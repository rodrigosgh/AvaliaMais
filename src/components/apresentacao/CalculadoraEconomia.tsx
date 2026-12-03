"use client";

import { useState } from "react";
import { formatarMoeda } from "@/lib/formatar";

const MENSALIDADE = 34.9;

function Campo({
  rotulo,
  ajuda,
  valor,
  min,
  max,
  passo,
  formatar,
  aoMudar,
}: {
  rotulo: string;
  ajuda: string;
  valor: number;
  min: number;
  max: number;
  passo: number;
  formatar: (v: number) => string;
  aoMudar: (v: number) => void;
}) {
  return (
    <label className="block">
      <span className="flex items-baseline justify-between gap-3">
        <span className="font-medium">{rotulo}</span>
        <span className="text-lg font-semibold tabular-nums text-amber-700 dark:text-amber-400">
          {formatar(valor)}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        step={passo}
        value={valor}
        onChange={(e) => aoMudar(Number(e.target.value))}
        className="mt-3 w-full accent-amber-500"
      />
      <span className="mt-1 block text-sm text-zinc-500">{ajuda}</span>
    </label>
  );
}

/** Simulação simples: quanto a loja deixa de perder com avaliações padronizadas. */
export function CalculadoraEconomia() {
  const [aparelhos, setAparelhos] = useState(20);
  const [diferenca, setDiferenca] = useState(40);

  const economia = aparelhos * diferenca;
  const saldo = economia - MENSALIDADE;
  const sePagaCom = Math.max(1, Math.ceil(MENSALIDADE / diferenca));

  return (
    <div className="grid gap-8 rounded-3xl border border-zinc-200 bg-white p-6 shadow-sm sm:p-8 md:grid-cols-2 dark:border-zinc-800 dark:bg-zinc-900/60">
      <div className="space-y-8">
        <Campo
          rotulo="Celulares usados comprados por mês"
          ajuda="Quantos aparelhos a loja compra de clientes, em média."
          valor={aparelhos}
          min={1}
          max={150}
          passo={1}
          formatar={(v) => String(v)}
          aoMudar={setAparelhos}
        />
        <Campo
          rotulo="Diferença média por aparelho"
          ajuda="Quanto se paga a mais (ou se perde na revenda) quando a avaliação é feita no olho."
          valor={diferenca}
          min={10}
          max={300}
          passo={5}
          formatar={formatarMoeda}
          aoMudar={setDiferenca}
        />
      </div>

      <div className="flex flex-col justify-center rounded-2xl bg-zinc-950 p-6 text-white dark:bg-zinc-950">
        <p className="text-sm text-zinc-400">Economia estimada por mês</p>
        <p className="mt-1 text-4xl font-bold tabular-nums tracking-tight text-amber-400">
          {formatarMoeda(economia)}
        </p>
        <dl className="mt-6 space-y-2 border-t border-white/10 pt-4 text-sm">
          <div className="flex justify-between gap-4">
            <dt className="text-zinc-400">Mensalidade do Avalia Mais</dt>
            <dd className="tabular-nums">− {formatarMoeda(MENSALIDADE)}</dd>
          </div>
          <div className="flex justify-between gap-4 font-semibold">
            <dt>Resultado no mês</dt>
            <dd className={`tabular-nums ${saldo >= 0 ? "text-emerald-400" : "text-red-400"}`}>
              {formatarMoeda(saldo)}
            </dd>
          </div>
        </dl>
        <p className="mt-4 text-sm text-zinc-400">
          Com esses números, o sistema se paga com{" "}
          <strong className="text-white">
            {sePagaCom} {sePagaCom === 1 ? "avaliação" : "avaliações"}
          </strong>{" "}
          por mês.
        </p>
      </div>
    </div>
  );
}
