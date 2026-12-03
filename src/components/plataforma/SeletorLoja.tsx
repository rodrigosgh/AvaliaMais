"use client";

import { usePathname, useRouter } from "next/navigation";
import { useTransition } from "react";
import { trocarLoja } from "@/app/plataforma/acoes";

/** Depois de trocar, páginas de um registro específico voltam à lista. */
function destino(caminho: string) {
  if (caminho.startsWith("/avaliacoes/")) return "/avaliacoes";
  return null;
}

/** Seletor da loja em operação (só para a conta master), no cabeçalho. */
export function SeletorLoja({
  lojas,
  atual,
}: {
  lojas: { id: string; nome: string }[];
  atual: string;
}) {
  const router = useRouter();
  const caminho = usePathname();
  const [pendente, iniciar] = useTransition();

  function trocar(lojaId: string) {
    iniciar(async () => {
      const r = await trocarLoja(lojaId);
      if (!r.ok) return;
      const para = destino(caminho);
      if (para) router.push(para);
      router.refresh();
    });
  }

  return (
    <label className="flex items-center">
      <span className="sr-only">Loja em operação</span>
      <select
        value={atual}
        disabled={pendente}
        onChange={(e) => trocar(e.target.value)}
        title="Loja em operação"
        className="max-w-32 truncate rounded-lg border border-amber-400 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900 outline-none focus:ring-2 focus:ring-amber-500/40 disabled:opacity-50 sm:max-w-44 dark:bg-amber-950/40 dark:text-amber-200"
      >
        {lojas.map((l) => (
          <option key={l.id} value={l.id} className="bg-white text-zinc-900 dark:bg-zinc-900 dark:text-white">
            {l.nome}
          </option>
        ))}
      </select>
    </label>
  );
}

/** Botão na página da loja (painel da plataforma) para operar nela. */
export function EntrarNaLoja({ lojaId, atual }: { lojaId: string; atual: boolean }) {
  const router = useRouter();
  const [pendente, iniciar] = useTransition();

  if (atual) {
    return <span className="text-sm font-medium text-emerald-700 dark:text-emerald-400">Você está operando nesta loja</span>;
  }

  return (
    <button
      type="button"
      disabled={pendente}
      onClick={() =>
        iniciar(async () => {
          const r = await trocarLoja(lojaId);
          if (r.ok) {
            router.push("/inicio");
            router.refresh();
          }
        })
      }
      className="rounded-xl border border-zinc-300 px-4 py-2 text-sm font-medium hover:bg-zinc-50 disabled:opacity-50 dark:border-zinc-700 dark:hover:bg-zinc-900"
      title="Fica registrado no histórico de acessos da loja"
    >
      {pendente ? "Entrando…" : "Operar nesta loja →"}
    </button>
  );
}
