"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { registrarAvaliacao } from "@/app/avaliacoes/acoes";
import { esquemaDadosCliente } from "@/lib/avaliacao/cliente";
import { primeiroErro } from "@/lib/avaliacao/esquema";
import type { RespostasAvaliacao } from "@/lib/avaliacao/tipos";

const CAMPO =
  "mt-1 w-full rounded-xl border border-zinc-300 bg-transparent px-3 py-2.5 outline-none focus:border-emerald-600 focus:ring-2 focus:ring-emerald-600/20 dark:border-zinc-700";

interface Props {
  modeloId: string;
  armazenamentoGb: number;
  respostas: RespostasAvaliacao;
}

export function RegistroAvaliacao({ modeloId, armazenamentoGb, respostas }: Props) {
  const router = useRouter();
  const [erro, setErro] = useState<string | null>(null);
  const [pendente, iniciar] = useTransition();

  function enviar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const cliente = {
      clienteNome: String(dados.get("clienteNome") ?? ""),
      clienteTelefone: String(dados.get("clienteTelefone") ?? ""),
      imei: String(dados.get("imei") ?? ""),
      observacoes: String(dados.get("observacoes") ?? ""),
    };
    const validacao = esquemaDadosCliente.safeParse(cliente);
    if (!validacao.success) {
      setErro(primeiroErro(validacao.error));
      return;
    }
    setErro(null);
    iniciar(async () => {
      const r = await registrarAvaliacao({ modeloId, armazenamentoGb, respostas, ...cliente });
      if (r.ok) router.push(`/avaliacoes/${r.numero}`);
      else setErro(r.erro);
    });
  }

  return (
    <form
      onSubmit={enviar}
      noValidate
      className="rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800"
    >
      <h3 className="font-semibold">Registrar avaliação</h3>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Dados do cliente são opcionais. O valor é recalculado e gravado pelo sistema.
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block text-sm font-medium">
          Nome do cliente
          <input name="clienteNome" maxLength={100} autoComplete="off" className={CAMPO} />
        </label>
        <label className="block text-sm font-medium">
          Telefone
          <input
            name="clienteTelefone"
            type="tel"
            inputMode="tel"
            maxLength={16}
            placeholder="(11) 91234-5678"
            autoComplete="off"
            className={CAMPO}
          />
        </label>
        <label className="block text-sm font-medium sm:col-span-2">
          IMEI do aparelho
          <input
            name="imei"
            inputMode="numeric"
            maxLength={17}
            placeholder="Disque *#06# para ver"
            autoComplete="off"
            className={`${CAMPO} font-mono`}
          />
        </label>
        <label className="block text-sm font-medium sm:col-span-2">
          Observações
          <textarea name="observacoes" maxLength={500} rows={2} className={CAMPO} />
        </label>
      </div>

      {erro && (
        <p
          role="alert"
          className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200"
        >
          {erro}
        </p>
      )}

      <button
        type="submit"
        disabled={pendente}
        className="mt-4 w-full rounded-xl bg-emerald-600 py-3 font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
      >
        {pendente ? "Registrando…" : "Registrar avaliação"}
      </button>
    </form>
  );
}
