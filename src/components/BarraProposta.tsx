"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

const BOTAO =
  "inline-flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold transition active:scale-[0.98] disabled:opacity-50";

export function BarraProposta({
  numero,
  nomeArquivo,
}: {
  numero: number;
  nomeArquivo: string;
}) {
  const urlPdf = `/avaliacoes/${numero}/proposta/pdf`;
  const [podeCompartilhar, setPodeCompartilhar] = useState(false);
  const [compartilhando, setCompartilhando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    // Compartilhar arquivos (ex.: WhatsApp) existe sobretudo no celular.
    const teste = new File([""], nomeArquivo, { type: "application/pdf" });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- detecção de recurso do navegador
    setPodeCompartilhar(typeof navigator.canShare === "function" && navigator.canShare({ files: [teste] }));
  }, [nomeArquivo]);

  async function compartilhar() {
    setCompartilhando(true);
    setErro(null);
    try {
      const resposta = await fetch(urlPdf);
      if (!resposta.ok) throw new Error();
      const arquivo = new File([await resposta.blob()], nomeArquivo, { type: "application/pdf" });
      await navigator.share({ files: [arquivo], title: "Proposta de compra" });
    } catch (e) {
      if (!(e instanceof DOMException && e.name === "AbortError")) {
        setErro("Não foi possível compartilhar. Use Baixar PDF.");
      }
    } finally {
      setCompartilhando(false);
    }
  }

  return (
    <div className="print:hidden">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/avaliacoes/${numero}`}
          className="mr-auto text-sm font-medium text-amber-700 hover:underline dark:text-amber-400"
        >
          ← Avaliação
        </Link>
        <button
          type="button"
          onClick={() => window.print()}
          className={`${BOTAO} border border-zinc-300 hover:bg-zinc-100 dark:border-zinc-700 dark:hover:bg-zinc-800`}
        >
          Imprimir
        </button>
        <a
          href={urlPdf}
          download={nomeArquivo}
          className={`${BOTAO} bg-amber-400 text-zinc-950 hover:bg-amber-500`}
        >
          Baixar PDF
        </a>
        {podeCompartilhar && (
          <button
            type="button"
            onClick={compartilhar}
            disabled={compartilhando}
            className={`${BOTAO} bg-zinc-900 text-white hover:bg-zinc-700 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200`}
          >
            {compartilhando ? "Preparando…" : "Compartilhar"}
          </button>
        )}
      </div>
      {erro && <p className="mt-2 text-sm text-red-600">{erro}</p>}
    </div>
  );
}
