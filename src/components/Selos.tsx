import type { StatusAvaliacao } from "@/lib/avaliacao/calculo";

export type Situacao = "pendente" | "aceita" | "recusada";

const SITUACAO: Record<Situacao, { rotulo: string; classe: string }> = {
  pendente: {
    rotulo: "Pendente",
    classe: "bg-amber-100 text-amber-800 dark:bg-amber-900/40 dark:text-amber-300",
  },
  aceita: {
    rotulo: "Comprado",
    classe: "bg-emerald-100 text-emerald-800 dark:bg-emerald-900/40 dark:text-emerald-300",
  },
  recusada: {
    rotulo: "Recusado",
    classe: "bg-zinc-200 text-zinc-700 dark:bg-zinc-800 dark:text-zinc-300",
  },
};

export const ROTULO_SITUACAO: Record<Situacao, string> = {
  pendente: "Pendente",
  aceita: "Comprado",
  recusada: "Recusado",
};

export function SeloSituacao({ situacao }: { situacao: Situacao }) {
  const s = SITUACAO[situacao];
  return (
    <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${s.classe}`}>
      {s.rotulo}
    </span>
  );
}

export function SeloStatus({ status }: { status: StatusAvaliacao }) {
  if (status === "aprovada") return null;
  return (
    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800 dark:bg-red-900/40 dark:text-red-300">
      {status === "bloqueada" ? "Compra não recomendada" : "Abaixo do mínimo"}
    </span>
  );
}
