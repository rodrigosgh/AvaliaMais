"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { atualizarLoja, criarLoja, vincularUsuario } from "@/app/plataforma/acoes";
import type { Papel, SituacaoLoja } from "@/lib/auth";
import { Aviso, BOTAO_PRIMARIO, BOTAO_SECUNDARIO, CAMPO, CampoNumero, type Mensagem } from "../admin/ui";

export const ROTULO_SITUACAO_LOJA: Record<SituacaoLoja, string> = {
  teste: "Em teste",
  ativa: "Ativa",
  suspensa: "Suspensa",
};

/** Cadastro de uma nova loja (já com a configuração padrão). */
export function NovaLoja() {
  const router = useRouter();
  const [aberto, setAberto] = useState(false);
  const [nome, setNome] = useState("");
  const [dias, setDias] = useState(14);
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [pendente, iniciar] = useTransition();

  function enviar() {
    iniciar(async () => {
      const r = await criarLoja({ nome, diasTeste: dias });
      if (r.ok) router.push(`/plataforma/lojas/${r.id}`);
      else setMensagem({ tipo: "erro", texto: r.erro });
    });
  }

  if (!aberto) {
    return (
      <button type="button" className={BOTAO_PRIMARIO} onClick={() => setAberto(true)}>
        + Nova loja
      </button>
    );
  }

  return (
    <div className="w-full space-y-3 rounded-2xl border border-zinc-200 p-5 dark:border-zinc-800">
      <h2 className="font-semibold">Nova loja</h2>
      <div className="grid gap-3 sm:grid-cols-[1fr_12rem]">
        <label className="block text-sm font-medium">
          Nome da loja
          <input
            value={nome}
            maxLength={80}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Ex.: Celulares do Centro"
            className={`${CAMPO} mt-1`}
          />
        </label>
        <div className="text-sm font-medium">
          Dias de teste grátis
          <CampoNumero className="mt-1" rotulo="Dias de teste" valor={dias} passo={1} sufixo="dias" onChange={setDias} />
        </div>
      </div>
      <p className="text-xs text-zinc-500">
        A loja começa com a configuração padrão de depreciações e o catálogo global. Use 0 dias para
        criá-la já ativa.
      </p>
      <Aviso mensagem={mensagem} />
      <div className="flex justify-end gap-2">
        <button type="button" className={BOTAO_SECUNDARIO} disabled={pendente} onClick={() => setAberto(false)}>
          Cancelar
        </button>
        <button type="button" className={BOTAO_PRIMARIO} disabled={pendente || !nome.trim()} onClick={enviar}>
          {pendente ? "Criando…" : "Criar loja"}
        </button>
      </div>
    </div>
  );
}

interface OpcaoLoja {
  id: string;
  nome: string;
}

interface UsuarioSemLoja {
  id: string;
  nome: string;
  email: string;
}

/** Vincula contas recém-cadastradas a uma loja. */
export function VincularUsuarios({ usuarios, lojas }: { usuarios: UsuarioSemLoja[]; lojas: OpcaoLoja[] }) {
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [pendente, iniciar] = useTransition();
  const [escolhas, setEscolhas] = useState<Record<string, { lojaId: string; papel: Papel }>>({});

  function vincular(usuarioId: string) {
    const escolha = escolhas[usuarioId] ?? { lojaId: lojas[0]?.id ?? "", papel: "atendente" as Papel };
    iniciar(async () => {
      const r = await vincularUsuario({ usuarioId, ...escolha });
      setMensagem(r.ok ? { tipo: "sucesso", texto: r.mensagem } : { tipo: "erro", texto: r.erro });
    });
  }

  return (
    <div className="space-y-3">
      <Aviso mensagem={mensagem} />
      <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {usuarios.map((u) => {
          const escolha = escolhas[u.id] ?? { lojaId: lojas[0]?.id ?? "", papel: "atendente" as Papel };
          const definir = (parcial: Partial<typeof escolha>) =>
            setEscolhas((e) => ({ ...e, [u.id]: { ...escolha, ...parcial } }));
          return (
            <li key={u.id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-48 flex-1">
                <span className="block font-semibold">{u.nome}</span>
                <span className="break-all text-sm text-zinc-500">{u.email}</span>
              </div>
              <select
                aria-label={`Loja de ${u.nome}`}
                value={escolha.lojaId}
                onChange={(e) => definir({ lojaId: e.target.value })}
                className={`${CAMPO} w-auto dark:bg-zinc-950`}
              >
                {lojas.map((l) => (
                  <option key={l.id} value={l.id}>
                    {l.nome}
                  </option>
                ))}
              </select>
              <select
                aria-label={`Papel de ${u.nome}`}
                value={escolha.papel}
                onChange={(e) => definir({ papel: e.target.value as Papel })}
                className={`${CAMPO} w-auto dark:bg-zinc-950`}
              >
                <option value="atendente">Atendente</option>
                <option value="admin">Administrador</option>
              </select>
              <button type="button" className={BOTAO_PRIMARIO} disabled={pendente || !escolha.lojaId} onClick={() => vincular(u.id)}>
                Vincular
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

/** Nome, situação e período de teste de uma loja. */
export function EditorLoja({
  loja,
}: {
  loja: { id: string; nome: string; situacao: SituacaoLoja; testeAte: string | null };
}) {
  const dataInicial = loja.testeAte
    ? new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(new Date(loja.testeAte))
    : "";
  const [nome, setNome] = useState(loja.nome);
  const [situacao, setSituacao] = useState<SituacaoLoja>(loja.situacao);
  const [testeAte, setTesteAte] = useState(dataInicial);
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [pendente, iniciar] = useTransition();

  const mudou = nome !== loja.nome || situacao !== loja.situacao || testeAte !== dataInicial;

  function salvar() {
    iniciar(async () => {
      const r = await atualizarLoja({
        lojaId: loja.id,
        nome,
        situacao,
        testeAte: situacao === "teste" ? testeAte || null : null,
      });
      setMensagem(r.ok ? { tipo: "sucesso", texto: r.mensagem } : { tipo: "erro", texto: r.erro });
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-3">
        <label className="block text-sm font-medium">
          Nome
          <input value={nome} maxLength={80} onChange={(e) => setNome(e.target.value)} className={`${CAMPO} mt-1`} />
        </label>
        <label className="block text-sm font-medium">
          Situação
          <select
            value={situacao}
            onChange={(e) => setSituacao(e.target.value as SituacaoLoja)}
            className={`${CAMPO} mt-1 dark:bg-zinc-950`}
          >
            {(Object.keys(ROTULO_SITUACAO_LOJA) as SituacaoLoja[]).map((s) => (
              <option key={s} value={s}>
                {ROTULO_SITUACAO_LOJA[s]}
              </option>
            ))}
          </select>
        </label>
        {situacao === "teste" && (
          <label className="block text-sm font-medium">
            Teste até
            <input type="date" value={testeAte} onChange={(e) => setTesteAte(e.target.value)} className={`${CAMPO} mt-1`} />
          </label>
        )}
      </div>
      {situacao === "suspensa" && (
        <p className="text-xs text-zinc-500">
          Loja suspensa: os usuários continuam vendo o histórico, mas não registram novas avaliações.
        </p>
      )}
      <Aviso mensagem={mensagem} />
      <div className="flex justify-end">
        <button type="button" className={BOTAO_PRIMARIO} disabled={!mudou || pendente} onClick={salvar}>
          {pendente ? "Salvando…" : "Salvar alterações"}
        </button>
      </div>
    </div>
  );
}
