import Link from "next/link";
import { sair } from "@/app/acoes";
import { obterUsuario } from "@/lib/auth";

const LINKS_ADMIN = [
  { href: "/admin/configuracoes", rotulo: "Depreciações" },
  { href: "/admin/precos", rotulo: "Modelos e preços" },
  { href: "/admin/usuarios", rotulo: "Usuários" },
];

export async function Cabecalho() {
  const usuario = await obterUsuario();

  return (
    <header className="border-b border-zinc-200 dark:border-zinc-800">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3">
        <Link href="/" className="text-lg font-bold tracking-tight">
          Avalia <span className="text-emerald-600">Mais</span>
        </Link>

        {usuario && (
          <>
            <div className="flex items-center gap-3 text-sm">
              <span className="hidden text-zinc-600 sm:inline dark:text-zinc-400">
                {usuario.nome}
                <span className="ml-1.5 rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium dark:bg-zinc-800">
                  {usuario.papel === "admin" ? "Admin" : "Atendente"}
                </span>
              </span>
              <form action={sair}>
                <button
                  type="submit"
                  className="font-medium text-zinc-600 hover:text-zinc-900 dark:text-zinc-400 dark:hover:text-white"
                >
                  Sair
                </button>
              </form>
            </div>

            <nav className="-mx-1 flex w-full gap-1 overflow-x-auto text-sm">
              <Link
                href="/avaliacao/nova"
                className="whitespace-nowrap rounded-lg bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-700"
              >
                Nova avaliação
              </Link>
              {usuario.papel === "admin" &&
                LINKS_ADMIN.map((l) => (
                  <Link
                    key={l.href}
                    href={l.href}
                    className="whitespace-nowrap rounded-lg px-3 py-1.5 font-medium text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                  >
                    {l.rotulo}
                  </Link>
                ))}
            </nav>
          </>
        )}
      </div>
    </header>
  );
}
