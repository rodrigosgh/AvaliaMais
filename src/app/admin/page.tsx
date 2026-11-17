import type { Metadata } from "next";
import Link from "next/link";
import { exigirAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "Administração · Avalia Mais" };

const SECOES = [
  {
    href: "/admin/configuracoes",
    titulo: "Depreciações",
    texto: "Percentual e critério de cada nota, verificações, margem e custos.",
  },
  {
    href: "/admin/precos",
    titulo: "Modelos e preços",
    texto: "Preço base de cada modelo e armazenamento; cadastro de novos modelos.",
  },
  {
    href: "/admin/usuarios",
    titulo: "Usuários",
    texto: "Defina quem é administrador ou atendente.",
  },
];

export default async function AdminPage() {
  await exigirAdmin();
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold">Administração</h1>
      <ul className="mt-6 space-y-3">
        {SECOES.map((s) => (
          <li key={s.href}>
            <Link
              href={s.href}
              className="flex items-center justify-between gap-4 rounded-2xl border border-zinc-200 p-5 hover:border-emerald-600 active:bg-zinc-50 dark:border-zinc-800 dark:active:bg-zinc-900"
            >
              <span>
                <span className="block font-semibold">{s.titulo}</span>
                <span className="mt-0.5 block text-sm text-zinc-600 dark:text-zinc-400">{s.texto}</span>
              </span>
              <span aria-hidden className="text-xl text-zinc-400">
                ›
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
