"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

interface Item {
  href: string;
  rotulo: string;
  icone: ReactNode;
  somenteAdmin?: boolean;
  somenteSuperadmin?: boolean;
}

const tracado = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 2,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
};

const ITENS: Item[] = [
  {
    href: "/",
    rotulo: "Início",
    icone: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden {...tracado}>
        <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z" />
      </svg>
    ),
  },
  {
    href: "/avaliacao/nova",
    rotulo: "Avaliar",
    icone: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden {...tracado}>
        <rect x="6" y="2" width="12" height="20" rx="2.5" />
        <path d="M12 8v6M9 11h6" />
      </svg>
    ),
  },
  {
    href: "/avaliacoes",
    rotulo: "Histórico",
    icone: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden {...tracado}>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </svg>
    ),
  },
  {
    href: "/admin",
    rotulo: "Admin",
    somenteAdmin: true,
    icone: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden {...tracado}>
        <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
        <circle cx="16" cy="6" r="2" />
        <circle cx="10" cy="12" r="2" />
        <circle cx="18" cy="18" r="2" />
      </svg>
    ),
  },
  {
    href: "/plataforma",
    rotulo: "Plataforma",
    somenteSuperadmin: true,
    icone: (
      <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden {...tracado}>
        <path d="M3 21h18M5 21V10l7-5 7 5v11" />
        <path d="M9 21v-5h6v5M9 12h.01M15 12h.01" />
      </svg>
    ),
  },
];

function ativo(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  if (href === "/avaliacoes") return pathname === "/avaliacoes" || pathname.startsWith("/avaliacoes/");
  return pathname === href || pathname.startsWith(`${href}/`);
}

interface Acesso {
  admin: boolean;
  superadmin: boolean;
}

function useItens({ admin, superadmin }: Acesso) {
  const pathname = usePathname();
  return ITENS.filter(
    (i) => (admin || !i.somenteAdmin) && (superadmin || !i.somenteSuperadmin),
  ).map((i) => ({
    ...i,
    ativo: ativo(pathname, i.href),
  }));
}

/** Menu horizontal no topo (telas médias e grandes). */
export function NavegacaoSuperior(acesso: Acesso) {
  const itens = useItens(acesso);
  return (
    <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
      {itens.map((i) => (
        <Link
          key={i.href}
          href={i.href}
          aria-current={i.ativo ? "page" : undefined}
          className={`rounded-lg px-3 py-1.5 text-sm font-medium transition ${
            i.ativo
              ? "bg-amber-50 text-amber-700 dark:bg-amber-950/40 dark:text-amber-400"
              : "text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
          }`}
        >
          {i.rotulo}
        </Link>
      ))}
    </nav>
  );
}

/** Barra fixa na parte de baixo da tela (celular), ao alcance do polegar. */
export function NavegacaoInferior(acesso: Acesso) {
  const itens = useItens(acesso);
  return (
    <nav
      aria-label="Principal"
      className="fixed inset-x-0 bottom-0 z-40 print:hidden border-t border-zinc-200 bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden dark:border-zinc-800"
    >
      <ul className="mx-auto flex h-16 max-w-md">
        {itens.map((i) => (
          <li key={i.href} className="flex-1">
            <Link
              href={i.href}
              aria-current={i.ativo ? "page" : undefined}
              className={`flex h-full flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition ${
                i.ativo
                  ? "text-amber-700 dark:text-amber-400"
                  : "text-zinc-500 active:text-zinc-900 dark:text-zinc-400"
              }`}
            >
              {i.icone}
              {i.rotulo}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
