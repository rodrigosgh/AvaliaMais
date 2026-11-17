"use client";

import { useState, useTransition } from "react";
import { definirPapel } from "@/app/admin/acoes";
import type { Papel } from "@/lib/auth";
import type { PerfilUsuario } from "@/lib/dados";
import { Aviso, CAMPO, type Mensagem } from "./ui";

export function ListaUsuarios({
  usuarios,
  idAtual,
}: {
  usuarios: PerfilUsuario[];
  idAtual: string;
}) {
  const [mensagem, setMensagem] = useState<Mensagem>(null);
  const [pendente, iniciar] = useTransition();

  function alterar(usuario: PerfilUsuario, papel: Papel) {
    iniciar(async () => {
      const r = await definirPapel(usuario.id, papel);
      setMensagem(r.ok ? { tipo: "sucesso", texto: r.mensagem } : { tipo: "erro", texto: r.erro });
    });
  }

  return (
    <div className="space-y-4">
      <Aviso mensagem={mensagem} />
      <ul className="divide-y divide-zinc-200 rounded-2xl border border-zinc-200 dark:divide-zinc-800 dark:border-zinc-800">
        {usuarios.map((u) => (
          <li key={u.id} className="flex flex-wrap items-center justify-between gap-3 p-4">
            <div>
              <span className="block font-semibold">
                {u.nome}
                {u.id === idAtual && <span className="ml-2 text-xs font-normal text-zinc-500">(você)</span>}
              </span>
              <span className="text-sm text-zinc-500">{u.email}</span>
            </div>
            <select
              aria-label={`Papel de ${u.nome}`}
              value={u.papel}
              disabled={pendente || u.id === idAtual}
              onChange={(e) => alterar(u, e.target.value as Papel)}
              className={`${CAMPO} w-auto`}
            >
              <option value="atendente">Atendente</option>
              <option value="admin">Administrador</option>
            </select>
          </li>
        ))}
      </ul>
    </div>
  );
}
