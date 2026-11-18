import type { ResultadoAvaliacao as Resultado } from "@/lib/avaliacao/calculo";
import { ROTULO_NOTA, type RegrasPreco } from "@/lib/avaliacao/tipos";
import { formatarMoeda } from "@/lib/formatar";

interface Props {
  resultado: Resultado;
  regras: RegrasPreco;
}

export function ResultadoAvaliacao({ resultado, regras }: Props) {
  const { status } = resultado;

  return (
    <div className="space-y-6">
      {status === "bloqueada" ? (
        <div className="rounded-2xl bg-red-50 p-6 text-red-900 dark:bg-red-950/40 dark:text-red-200">
          <span className="text-sm font-semibold uppercase tracking-wide">
            Compra não recomendada
          </span>
          <ul className="mt-2 list-disc pl-5">
            {resultado.motivosBloqueio.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
        </div>
      ) : (
        <div className="rounded-2xl bg-amber-400 p-6 text-zinc-950">
          <span className="text-sm font-semibold uppercase tracking-wide opacity-80">
            Valor de compra
          </span>
          <p className="mt-1 text-4xl font-bold">{formatarMoeda(resultado.oferta)}</p>
          {status === "abaixo-do-minimo" && (
            <p className="mt-3 rounded-lg bg-zinc-950/10 p-3 text-sm">
              Valor abaixo do mínimo de {formatarMoeda(regras.ofertaMinima)} definido
              pela loja. Avalie se vale a pena comprar.
            </p>
          )}
        </div>
      )}

      <section className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
        <h3 className="font-semibold">Depreciações aplicadas</h3>
        {resultado.itens.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500">
            Nenhuma: aparelho em estado perfeito.
          </p>
        ) : (
          <ul className="mt-3 divide-y divide-zinc-200 dark:divide-zinc-800">
            {resultado.itens.map((item) => (
              <li key={item.id} className="flex justify-between gap-4 py-2 text-sm">
                <span>
                  {item.descricao}
                  {item.nota && (
                    <span className="text-zinc-500">
                      {" "}
                      · {item.nota} ({ROTULO_NOTA[item.nota]})
                    </span>
                  )}
                </span>
                <span className="font-medium text-red-600">−{item.percentual}%</span>
              </li>
            ))}
          </ul>
        )}
        {resultado.depreciacaoBruta > resultado.depreciacaoAplicada && (
          <p className="mt-3 text-sm text-zinc-500">
            Soma de {resultado.depreciacaoBruta}% limitada ao teto de{" "}
            {resultado.depreciacaoAplicada}%.
          </p>
        )}
      </section>

      <section className="rounded-2xl border border-zinc-200 p-6 dark:border-zinc-800">
        <h3 className="font-semibold">Composição do valor (uso interno)</h3>
        <dl className="mt-3 space-y-2 text-sm">
          <Linha rotulo="Preço base (seminovo perfeito)" valor={resultado.precoBase} />
          <Linha
            rotulo={`Depreciação total (−${resultado.depreciacaoAplicada}%)`}
            valor={resultado.valorRevenda - resultado.precoBase}
          />
          <Linha rotulo="Valor estimado de revenda" valor={resultado.valorRevenda} forte />
          <Linha rotulo={`Margem da loja (${regras.margemLucro}%)`} />
          <Linha rotulo="Custo de preparação" valor={-regras.custoFixo} />
          <Linha rotulo="Lucro estimado na revenda" valor={resultado.lucroEstimado} forte />
        </dl>
      </section>
    </div>
  );
}

function Linha({
  rotulo,
  valor,
  forte,
}: {
  rotulo: string;
  valor?: number;
  forte?: boolean;
}) {
  return (
    <div className={`flex justify-between gap-4 ${forte ? "font-semibold" : ""}`}>
      <dt className={forte ? "" : "text-zinc-600 dark:text-zinc-400"}>{rotulo}</dt>
      {valor !== undefined && <dd>{formatarMoeda(valor)}</dd>}
    </div>
  );
}
