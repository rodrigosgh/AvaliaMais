import type { SituacaoLoja } from "@/lib/auth";

const ESTILO: Record<SituacaoLoja, string> = {
  ativa: "bg-emerald-100 text-emerald-900 dark:bg-emerald-900/40 dark:text-emerald-200",
  teste: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  suspensa: "bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-200",
};

const data = new Intl.DateTimeFormat("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" });

export function SeloLoja({ situacao, testeAte }: { situacao: SituacaoLoja; testeAte: string | null }) {
  const vencido = situacao === "teste" && testeAte !== null && new Date(testeAte) < new Date();
  const texto =
    situacao === "ativa"
      ? "Ativa"
      : situacao === "suspensa"
        ? "Suspensa"
        : vencido
          ? "Teste vencido"
          : testeAte
            ? `Teste até ${data.format(new Date(testeAte))}`
            : "Em teste";
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${vencido ? ESTILO.suspensa : ESTILO[situacao]}`}
    >
      {texto}
    </span>
  );
}
