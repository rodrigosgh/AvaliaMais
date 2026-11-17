"use client";

import { useMemo, useState } from "react";
import type { Marca, Modelo, Variante } from "@/lib/catalogo/tipos";
import {
  formatarArmazenamento,
  formatarMoeda,
  normalizarBusca,
} from "@/lib/formatar";

interface Props {
  modelos: Modelo[];
  marcas: Marca[];
  onSelecionar: (modelo: Modelo, variante: Variante) => void;
}

export function SeletorModelo({ modelos, marcas, onSelecionar }: Props) {
  const [busca, setBusca] = useState("");
  const [marca, setMarca] = useState<Marca | null>(null);
  const [modeloAberto, setModeloAberto] = useState<string | null>(null);

  const filtrados = useMemo(() => {
    const termo = normalizarBusca(busca.trim());
    return modelos.filter(
      (m) =>
        (!marca || m.marca === marca) &&
        (!termo || normalizarBusca(`${m.marca} ${m.nome}`).includes(termo)),
    );
  }, [modelos, busca, marca]);

  return (
    <div>
      <input
        type="search"
        value={busca}
        onChange={(e) => setBusca(e.target.value)}
        placeholder="Buscar modelo (ex.: iPhone 13, Galaxy S24)"
        maxLength={60}
        autoFocus
        className="w-full rounded-xl border border-zinc-300 bg-transparent px-4 py-3 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 dark:border-zinc-700"
      />

      <div className="mt-3 flex flex-wrap gap-2">
        {[null, ...marcas].map((m) => (
          <button
            key={m ?? "todas"}
            type="button"
            onClick={() => setMarca(m)}
            className={`rounded-full px-3 py-1 text-sm font-medium transition ${
              marca === m
                ? "bg-emerald-600 text-white"
                : "bg-zinc-100 text-zinc-700 hover:bg-zinc-200 dark:bg-zinc-800 dark:text-zinc-300 dark:hover:bg-zinc-700"
            }`}
          >
            {m ?? "Todas"}
          </button>
        ))}
      </div>

      <ul className="mt-6 grid gap-3 sm:grid-cols-2">
        {filtrados.map((m) => {
          const aberto = modeloAberto === m.id;
          return (
            <li
              key={m.id}
              className={`rounded-2xl border p-4 transition ${
                aberto
                  ? "border-emerald-600 ring-2 ring-emerald-600/20"
                  : "border-zinc-200 dark:border-zinc-800"
              }`}
            >
              <button
                type="button"
                onClick={() => setModeloAberto(aberto ? null : m.id)}
                className="w-full text-left"
                aria-expanded={aberto}
              >
                <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                  {m.marca} · {m.anoLancamento}
                </span>
                <span className="block text-lg font-semibold">{m.nome}</span>
              </button>

              {aberto && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {m.variantes.map((v) => (
                    <button
                      key={v.armazenamentoGb}
                      type="button"
                      onClick={() => onSelecionar(m, v)}
                      className="rounded-xl border border-zinc-300 px-3 py-2 text-left hover:border-emerald-600 hover:bg-emerald-50 dark:border-zinc-700 dark:hover:bg-emerald-950/40"
                    >
                      <span className="block font-semibold">
                        {formatarArmazenamento(v.armazenamentoGb)}
                      </span>
                      <span className="block text-xs text-zinc-500">
                        Base {formatarMoeda(v.precoBase)}
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </li>
          );
        })}
      </ul>

      {filtrados.length === 0 && (
        <p className="mt-10 text-center text-zinc-500">
          Nenhum modelo encontrado para essa busca.
        </p>
      )}
    </div>
  );
}
