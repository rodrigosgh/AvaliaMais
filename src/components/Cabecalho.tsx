import Link from "next/link";
import { sair } from "@/app/acoes";
import { obterUsuario } from "@/lib/auth";
import { opcoesDeLoja } from "@/lib/plataforma";
import { SeletorLoja } from "./plataforma/SeletorLoja";
import { AlternarTema } from "./AlternarTema";
import { NavegacaoInferior, NavegacaoSuperior } from "./Navegacao";

export async function Cabecalho() {
  const usuario = await obterUsuario();
  const admin = usuario?.papel === "admin";
  const superadmin = usuario?.superadmin === true;
  const lojas = superadmin ? await opcoesDeLoja() : [];

  return (
    <>
      <header className="sticky top-0 z-30 print:hidden border-b border-zinc-200 bg-background/95 backdrop-blur dark:border-zinc-800">
        <div className="mx-auto flex h-14 max-w-5xl items-center justify-between gap-4 px-4">
          <Link href={usuario ? "/inicio" : "/"} className="text-lg font-bold tracking-tight">
            Avalia <span className="text-amber-500">Mais</span>
          </Link>

          {usuario && <NavegacaoSuperior admin={admin} superadmin={superadmin} />}

          <div className="flex items-center gap-2 text-sm">
            <AlternarTema />
            {usuario && (
              <>
                <span className="flex items-center gap-1.5 text-zinc-600 dark:text-zinc-400">
                  {superadmin ? (
                    <SeletorLoja lojas={lojas} atual={usuario.loja.id} />
                  ) : (
                    <span className="hidden max-w-40 truncate sm:inline" title={usuario.loja.nome}>
                      {usuario.nome} · {usuario.loja.nome}
                    </span>
                  )}
                  <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs font-medium dark:bg-zinc-800">
                    {superadmin ? "Master" : admin ? "Admin" : "Atendente"}
                  </span>
                </span>
                <form action={sair}>
                  <button
                    type="submit"
                    className="rounded-lg px-2 py-1 font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900 dark:text-zinc-400 dark:hover:bg-zinc-800 dark:hover:text-white"
                  >
                    Sair
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </header>
      {usuario && <NavegacaoInferior admin={admin} superadmin={superadmin} />}
    </>
  );
}
