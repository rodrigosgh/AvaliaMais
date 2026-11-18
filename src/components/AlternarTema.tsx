"use client";

import { COOKIE_TEMA, type Tema } from "@/lib/tema/constantes";

/**
 * Botão sol/lua. Os ícones são trocados só por CSS (classe .dark),
 * então o servidor e o navegador sempre renderizam o mesmo HTML.
 */
export function AlternarTema() {
  function alternar() {
    const raiz = document.documentElement;
    const tema: Tema = raiz.classList.toggle("dark") ? "escuro" : "claro";
    const seguro = location.protocol === "https:" ? "; secure" : "";
    document.cookie = `${COOKIE_TEMA}=${tema}; path=/; max-age=31536000; samesite=lax${seguro}`;
  }

  return (
    <button
      type="button"
      onClick={alternar}
      aria-label="Alternar entre modo claro e escuro"
      title="Alternar modo claro/escuro"
      className="flex h-9 w-9 items-center justify-center rounded-full text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 active:scale-95 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-white"
    >
      {/* Lua: aparece no modo claro (clique para escurecer) */}
      <svg
        viewBox="0 0 24 24"
        className="h-5 w-5 dark:hidden"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z" />
      </svg>
      {/* Sol: aparece no modo escuro (clique para clarear) */}
      <svg
        viewBox="0 0 24 24"
        className="hidden h-5 w-5 text-amber-400 dark:block"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden
      >
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </svg>
    </button>
  );
}
