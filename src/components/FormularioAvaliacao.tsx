"use client";

import { pendenciasAvaliacao } from "@/lib/avaliacao/calculo";
import {
  NOTAS,
  ROTULO_NOTA,
  type ConfiguracaoAvaliacao,
  type Nota,
  type RespostasAvaliacao,
} from "@/lib/avaliacao/tipos";

interface Props {
  config: ConfiguracaoAvaliacao;
  respostas: RespostasAvaliacao;
  onChange: (respostas: RespostasAvaliacao) => void;
  onConcluir: () => void;
}

const COR_NOTA: Record<Nota, string> = {
  1: "bg-red-600 border-red-600",
  2: "bg-orange-500 border-orange-500",
  3: "bg-amber-500 border-amber-500",
  4: "bg-lime-600 border-lime-600",
  5: "bg-emerald-600 border-emerald-600",
};

export function FormularioAvaliacao({ config, respostas, onChange, onConcluir }: Props) {
  const pendentes = pendenciasAvaliacao(respostas, config);
  const total = config.aspectos.length + config.verificacoes.length;
  const respondidos = total - pendentes.length;

  const definirNota = (id: string, nota: Nota) =>
    onChange({ ...respostas, notas: { ...respostas.notas, [id]: nota } });

  const definirVerificacao = (id: string, valor: boolean) =>
    onChange({
      ...respostas,
      verificacoes: { ...respostas.verificacoes, [id]: valor },
    });

  const marcarTudoOtimo = () =>
    onChange({
      ...respostas,
      notas: Object.fromEntries(config.aspectos.map((a) => [a.id, 5 as Nota])),
    });

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h3 className="text-lg font-semibold">Condição do aparelho</h3>
        <button
          type="button"
          onClick={marcarTudoOtimo}
          className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
        >
          Marcar todos como ótimo
        </button>
      </div>

      <ul className="mt-4 space-y-3">
        {config.aspectos.map((aspecto) => {
          const nota = respostas.notas[aspecto.id];
          return (
            <li
              key={aspecto.id}
              className="rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="font-semibold">{aspecto.nome}</span>
                {nota && (
                  <span className="text-sm text-zinc-500">
                    {ROTULO_NOTA[nota]} · {aspecto.criterios[nota]}
                  </span>
                )}
              </div>
              <div
                className="mt-3 grid grid-cols-5 gap-2"
                role="radiogroup"
                aria-label={aspecto.nome}
              >
                {NOTAS.map((n) => {
                  const ativo = nota === n;
                  return (
                    <button
                      key={n}
                      type="button"
                      role="radio"
                      aria-checked={ativo}
                      title={aspecto.criterios[n]}
                      onClick={() => definirNota(aspecto.id, n)}
                      className={`rounded-xl border px-1 py-2 text-center transition ${
                        ativo
                          ? `${COR_NOTA[n]} text-white`
                          : "border-zinc-300 hover:border-zinc-400 dark:border-zinc-700"
                      }`}
                    >
                      <span className="block text-lg font-bold leading-none">{n}</span>
                      <span className="mt-1 block text-[11px] leading-none">
                        {ROTULO_NOTA[n]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>

      <h3 className="mt-8 text-lg font-semibold">Verificações</h3>
      <ul className="mt-4 space-y-3">
        {config.verificacoes.map((v) => {
          const valor = respostas.verificacoes[v.id];
          return (
            <li
              key={v.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-200 p-4 dark:border-zinc-800"
            >
              <span className="font-medium">{v.pergunta}</span>
              <div className="flex gap-2">
                {[true, false].map((opcao) => {
                  const ativo = valor === opcao;
                  const problema = opcao === v.respostaProblema;
                  return (
                    <button
                      key={String(opcao)}
                      type="button"
                      aria-pressed={ativo}
                      onClick={() => definirVerificacao(v.id, opcao)}
                      className={`w-20 rounded-xl border py-2 font-medium transition ${
                        ativo
                          ? problema
                            ? "border-red-600 bg-red-600 text-white"
                            : "border-emerald-600 bg-emerald-600 text-white"
                          : "border-zinc-300 hover:border-zinc-400 dark:border-zinc-700"
                      }`}
                    >
                      {opcao ? "Sim" : "Não"}
                    </button>
                  );
                })}
              </div>
            </li>
          );
        })}
      </ul>

      <div className="sticky bottom-[var(--nav-inferior)] z-20 mt-8 border-t border-zinc-200 bg-background py-4 dark:border-zinc-800">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm text-zinc-600 dark:text-zinc-400">
            {respondidos} de {total} itens avaliados
          </span>
          <button
            type="button"
            disabled={pendentes.length > 0}
            onClick={onConcluir}
            className="rounded-xl bg-emerald-600 px-6 py-3 font-semibold text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-40"
          >
            Calcular valor
          </button>
        </div>
      </div>
    </div>
  );
}
