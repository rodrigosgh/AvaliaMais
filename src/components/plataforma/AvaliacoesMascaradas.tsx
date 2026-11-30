"use client";

import { useState, useTransition } from "react";
import { revelarAvaliacao, type DadosRevelados } from "@/app/plataforma/acoes";
import { formatarTelefone } from "@/lib/avaliacao/cliente";
import { formatarDataHora, formatarMoeda, formatarNumeroAvaliacao } from "@/lib/formatar";
import type { AvaliacaoMascarada } from "@/lib/plataforma";
import { SeloSituacao } from "../Selos";
import { BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO } from "../admin/ui";

/**
 * Avaliações de uma loja com os dados pessoais dos clientes mascarados.
 * Revelar exige um motivo e fica registrado (visível também para a loja).
 */
export function AvaliacoesMascaradas({ itens }: { itens: AvaliacaoMascarada[] }) {
  return (
    <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
      {itens.map((a) => (
        <Linha key={a.id} a={a} />
      ))}
    </ul>
  );
}

function Linha({ a }: { a: AvaliacaoMascarada }) {
  const [pedindo, setPedindo] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [dados, setDados] = useState<DadosRevelados | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();
  const temDadosPessoais = Boolean(a.clienteNome || a.clienteTelefone || a.imei || a.temObservacoes);

  function revelar() {
    setErro(null);
    iniciar(async () => {
      const r = await revelarAvaliacao({ avaliacaoId: a.id, motivo });
      if (r.ok) {
        setDados(r.dados);
        setPedindo(false);
      } else {
        setErro(r.erro);
      }
    });
  }

  return (
    <li className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs text-zinc-500">{formatarNumeroAvaliacao(a.numero)}</span>
            <span className="font-semibold">{a.aparelho}</span>
            <SeloSituacao situacao={a.situacao} />
          </p>
          <p className="mt-0.5 text-xs text-zinc-500">
            {formatarDataHora(a.criadoEm)} · {a.atendenteNome}
          </p>
        </div>
        <span className="font-semibold tabular-nums">
          {a.status === "bloqueada" ? "Bloqueada" : formatarMoeda(a.oferta)}
        </span>
      </div>

      {temDadosPessoais && (
        <div className="mt-2 rounded-lg bg-zinc-50 p-3 text-sm dark:bg-zinc-900">
          {dados ? (
            <dl className="grid gap-1 sm:grid-cols-2">
              <Dado rotulo="Cliente" valor={dados.clienteNome} />
              <Dado rotulo="Telefone" valor={dados.clienteTelefone && formatarTelefone(dados.clienteTelefone)} />
              <Dado rotulo="IMEI" valor={dados.imei} />
              <Dado rotulo="Observações" valor={dados.observacoes} />
            </dl>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-zinc-600 dark:text-zinc-400">
                {[a.clienteNome, a.clienteTelefone, a.imei].filter(Boolean).join(" · ") || "Observações ocultas"}
              </span>
              {!pedindo && (
                <button
                  type="button"
                  onClick={() => setPedindo(true)}
                  className="text-xs font-medium text-amber-700 hover:underline dark:text-amber-400"
                >
                  Ver dados completos
                </button>
              )}
            </div>
          )}

          {pedindo && !dados && (
            <div className="mt-3 space-y-2">
              <label className="block text-xs font-medium">
                Motivo do acesso (fica registrado e visível para a loja)
                <input
                  value={motivo}
                  maxLength={200}
                  onChange={(e) => setMotivo(e.target.value)}
                  placeholder="Ex.: suporte solicitado pela loja"
                  className={`${CAMPO} mt-1`}
                />
              </label>
              {erro && <p className="text-xs text-red-600">{erro}</p>}
              <div className="flex justify-end gap-2">
                <button type="button" className={BOTAO_SECUNDARIO} disabled={pendente} onClick={() => setPedindo(false)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className={`${BOTAO_PRIMARIO} py-2 text-sm`}
                  disabled={pendente || motivo.trim().length < 3}
                  onClick={revelar}
                >
                  {pendente ? "Abrindo…" : "Revelar e registrar"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </li>
  );
}

function Dado({ rotulo, valor }: { rotulo: string; valor: string | null }) {
  if (!valor) return null;
  return (
    <div className="min-w-0">
      <dt className="text-xs text-zinc-500">{rotulo}</dt>
      <dd className="break-words">{valor}</dd>
    </div>
  );
}
