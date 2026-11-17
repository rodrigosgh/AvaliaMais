"use client";

import type { ReactNode } from "react";

export const CAMPO =
  "w-full rounded-lg border border-zinc-300 bg-transparent px-3 py-2 text-sm outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 disabled:opacity-50 dark:border-zinc-700";

export const BOTAO_PRIMARIO =
  "rounded-xl bg-emerald-600 px-5 py-2.5 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40";

export const BOTAO_SECUNDARIO =
  "rounded-xl border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50 disabled:opacity-40 dark:border-zinc-700 dark:hover:bg-zinc-900";

export type Mensagem = { tipo: "sucesso" | "erro"; texto: string } | null;

export function Aviso({ mensagem }: { mensagem: Mensagem }) {
  if (!mensagem) return null;
  return (
    <p
      role={mensagem.tipo === "erro" ? "alert" : "status"}
      className={`rounded-lg p-3 text-sm ${
        mensagem.tipo === "erro"
          ? "bg-red-50 text-red-800 dark:bg-red-950/40 dark:text-red-200"
          : "bg-emerald-50 text-emerald-800 dark:bg-emerald-950/40 dark:text-emerald-200"
      }`}
    >
      {mensagem.texto}
    </p>
  );
}

/** Campo numérico que aceita vírgula ou ponto como separador decimal. */
export function CampoNumero({
  valor,
  onChange,
  rotulo,
  sufixo,
  prefixo,
  passo = 0.5,
  className = "",
}: {
  valor: number;
  onChange: (valor: number) => void;
  rotulo: string;
  sufixo?: string;
  prefixo?: string;
  passo?: number;
  className?: string;
}) {
  return (
    <div className={`flex items-center gap-1 ${className}`}>
      {prefixo && <span className="text-xs text-zinc-500">{prefixo}</span>}
      <input
        type="number"
        inputMode="decimal"
        step={passo}
        min={0}
        aria-label={rotulo}
        value={Number.isNaN(valor) ? "" : valor}
        onChange={(e) => onChange(e.target.value === "" ? NaN : Number(e.target.value))}
        className={`${CAMPO} text-right tabular-nums`}
      />
      {sufixo && <span className="text-xs text-zinc-500">{sufixo}</span>}
    </div>
  );
}

export function Secao({
  titulo,
  descricao,
  children,
  acao,
}: {
  titulo: string;
  descricao?: string;
  children: ReactNode;
  acao?: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">{titulo}</h2>
          {descricao && (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{descricao}</p>
          )}
        </div>
        {acao}
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}
