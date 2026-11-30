import type { Metadata } from "next";
import { ListaUsuarios } from "@/components/admin/ListaUsuarios";
import { exigirAdmin } from "@/lib/auth";
import { listarUsuarios } from "@/lib/dados";

export const metadata: Metadata = { title: "Usuários · Avalia Mais" };

export default async function UsuariosPage() {
  const admin = await exigirAdmin();
  const usuarios = await listarUsuarios(admin.loja.id);

  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-8">
      <h1 className="text-2xl font-bold">Usuários · {admin.loja.nome}</h1>
      <p className="mt-1 text-zinc-600 dark:text-zinc-400">
        Administradores alteram preços e depreciações; atendentes apenas fazem avaliações.
      </p>
      <p className="mt-3 rounded-xl bg-zinc-100 p-4 text-sm text-zinc-700 dark:bg-zinc-900 dark:text-zinc-300">
        Para incluir alguém na equipe, peça o cadastro ao suporte do Avalia Mais: a conta é vinculada
        à sua loja como atendente e pode ser promovida aqui. (Em breve: convite por e-mail direto daqui.)
      </p>
      <div className="mt-6">
        <ListaUsuarios usuarios={usuarios} idAtual={admin.id} />
      </div>
    </main>
  );
}
