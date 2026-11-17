import Link from "next/link";
import { exigirUsuario } from "@/lib/auth";

const ATALHOS_ADMIN = [
  {
    href: "/admin/configuracoes",
    titulo: "Depreciações",
    texto: "Percentuais por nota, verificações, margem e custos.",
  },
  {
    href: "/admin/precos",
    titulo: "Modelos e preços",
    texto: "Preço base de cada modelo e armazenamento.",
  },
  {
    href: "/admin/usuarios",
    titulo: "Usuários",
    texto: "Defina quem é administrador ou atendente.",
  },
];

export default async function Home() {
  const usuario = await exigirUsuario();

  return (
    <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-10">
      <h1 className="text-3xl font-bold tracking-tight">Olá, {usuario.nome}!</h1>
      <p className="mt-2 text-zinc-600 dark:text-zinc-400">
        Avalie o aparelho do cliente e calcule o valor de compra em poucos passos.
      </p>

      <Link
        href="/avaliacao/nova"
        className="mt-8 flex items-center justify-between rounded-2xl bg-emerald-600 p-6 text-white hover:bg-emerald-700"
      >
        <span>
          <span className="block text-xl font-semibold">Nova avaliação</span>
          <span className="text-sm opacity-90">Modelo → condição → valor de compra</span>
        </span>
        <span aria-hidden className="text-2xl">
          →
        </span>
      </Link>

      {usuario.papel === "admin" && (
        <section className="mt-10">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            Administração
          </h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {ATALHOS_ADMIN.map((a) => (
              <li key={a.href}>
                <Link
                  href={a.href}
                  className="block h-full rounded-2xl border border-zinc-200 p-5 hover:border-emerald-600 dark:border-zinc-800"
                >
                  <span className="font-semibold">{a.titulo}</span>
                  <span className="mt-1 block text-sm text-zinc-600 dark:text-zinc-400">
                    {a.texto}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
