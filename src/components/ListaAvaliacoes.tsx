import Link from "next/link";
import type { ResumoAvaliacao } from "@/lib/avaliacoes";
import { formatarDataHora, formatarMoeda, formatarNumeroAvaliacao } from "@/lib/formatar";
import { SeloSituacao, SeloStatus } from "./Selos";

export function ListaAvaliacoes({
  itens,
  mostrarAtendente,
}: {
  itens: ResumoAvaliacao[];
  mostrarAtendente: boolean;
}) {
  return (
    <ul className="divide-y divide-zinc-200 overflow-hidden rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
      {itens.map((a) => (
        <li key={a.numero}>
          <Link
            href={`/avaliacoes/${a.numero}`}
            className="flex items-center justify-between gap-3 p-4 hover:bg-zinc-50 active:bg-zinc-100 dark:hover:bg-zinc-900 dark:active:bg-zinc-800"
          >
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs text-zinc-500">
                  {formatarNumeroAvaliacao(a.numero)}
                </span>
                <SeloSituacao situacao={a.situacao} />
                <SeloStatus status={a.status} />
              </div>
              <p className="mt-1 truncate font-semibold">{a.aparelho}</p>
              <p className="truncate text-sm text-zinc-500">
                {formatarDataHora(a.criadoEm)}
                {a.clienteNome && ` · ${a.clienteNome}`}
                {mostrarAtendente && ` · por ${a.atendenteNome}`}
              </p>
            </div>
            <span className="shrink-0 text-right font-semibold tabular-nums">
              {formatarMoeda(a.oferta)}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
