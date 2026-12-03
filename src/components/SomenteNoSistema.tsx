"use client";

import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

/**
 * Cabeçalho e menu do sistema ficam fora da página de apresentação (/),
 * que tem o próprio topo com o botão "Acessar".
 */
export function SomenteNoSistema({ children }: { children: ReactNode }) {
  return usePathname() === "/" ? null : children;
}
