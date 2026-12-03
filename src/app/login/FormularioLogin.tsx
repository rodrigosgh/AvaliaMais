"use client";

import { useState, type FormEvent } from "react";
import { criarClienteNavegador } from "@/lib/supabase/navegador";

const CAMPO =
  "mt-1 w-full rounded-xl border border-zinc-300 bg-transparent px-4 py-3 outline-none focus:border-amber-500 focus:ring-2 focus:ring-amber-500/30 dark:border-zinc-700";

export function FormularioLogin() {
  const [erro, setErro] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);

  async function entrar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const dados = new FormData(evento.currentTarget);
    const email = String(dados.get("email") ?? "").trim();
    const senha = String(dados.get("senha") ?? "");
    if (!email || !senha) {
      setErro("Informe e-mail e senha.");
      return;
    }

    setEnviando(true);
    setErro(null);
    const supabase = criarClienteNavegador();
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });

    if (error) {
      setEnviando(false);
      // Mensagem genérica: não revela se o e-mail está cadastrado.
      setErro(
        error.status === 429
          ? "Muitas tentativas. Aguarde alguns minutos e tente novamente."
          : "E-mail ou senha incorretos.",
      );
      return;
    }
    // Carregamento completo: o layout (cabeçalho e menu) foi montado sem
    // sessão e precisa ser refeito pelo servidor já com o usuário logado.
    window.location.replace("/inicio");
  }

  return (
    <form onSubmit={entrar} className="mt-8 space-y-4" noValidate>
      <label className="block">
        <span className="text-sm font-medium">E-mail</span>
        <input
          name="email"
          type="email"
          autoComplete="username"
          required
          maxLength={254}
          className={CAMPO}
        />
      </label>
      <label className="block">
        <span className="text-sm font-medium">Senha</span>
        <input
          name="senha"
          type="password"
          autoComplete="current-password"
          required
          maxLength={200}
          className={CAMPO}
        />
      </label>
      {erro && (
        <p
          role="alert"
          className="rounded-lg bg-red-50 p-3 text-sm text-red-800 dark:bg-red-950/40 dark:text-red-200"
        >
          {erro}
        </p>
      )}
      <button
        type="submit"
        disabled={enviando}
        className="w-full rounded-xl bg-amber-400 py-3 font-semibold text-zinc-950 hover:bg-amber-500 disabled:opacity-50"
      >
        {enviando ? "Entrando…" : "Entrar"}
      </button>
    </form>
  );
}
