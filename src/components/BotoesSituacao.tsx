"use client";

import { useState, useTransition } from "react";
import { definirSituacao } from "@/app/avaliacoes/acoes";
import type { Situacao } from "./Selos";

export function BotoesSituacao({ numero, situacao }: { numero: number; situacao: Situacao }) {
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  const alterar = (nova: Situacao) =>
    iniciar(async () => {
      const r = await definirSituacao(numero, nova);
      setErro(r.ok ? null : (r.erro ?? "Erro ao atualizar."));
    });

  if (situacao !== "pendente") {
    return (
      <div className="flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={pendente}
          onClick={() => alterar("pendente")}
          className="text-sm font-medium text-zinc-600 hover:underline disabled:opacity-50 dark:text-zinc-400"
        >
          Voltar para pendente
        </button>
        {erro && <span className="text-sm text-red-600">{erro}</span>}
      </div>
    );
  }

  return (
    <div>
      <p className="text-sm font-medium">O cliente aceitou a proposta?</p>
      <div className="mt-2 grid grid-cols-2 gap-2">
        <button
          type="button"
          disabled={pendente}
          onClick={() => alterar("aceita")}
          className="rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          Sim, comprado
        </button>
        <button
          type="button"
          disabled={pendente}
          onClick={() => alterar("recusada")}
          className="rounded-xl border border-zinc-300 py-3 font-semibold hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
        >
          Não, recusou
        </button>
      </div>
      {erro && <p className="mt-2 text-sm text-red-600">{erro}</p>}
    </div>
  );
}
