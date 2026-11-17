import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { criarClienteServidor } from "./supabase/servidor";

export type Papel = "admin" | "atendente";

export interface Usuario {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
}

/**
 * Usuário logado, com a sessão validada no servidor.
 * Retorna null se não houver sessão válida ou perfil.
 */
export const obterUsuario = cache(async (): Promise<Usuario | null> => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;

  const { data: perfil } = await supabase
    .from("perfis")
    .select("email, nome, papel")
    .eq("id", claims.sub)
    .maybeSingle();
  if (!perfil) return null;

  return {
    id: claims.sub,
    email: perfil.email,
    nome: perfil.nome,
    papel: perfil.papel === "admin" ? "admin" : "atendente",
  };
});

/** Há uma sessão válida, independentemente de existir perfil. */
export async function temSessao(): Promise<boolean> {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  return Boolean(data?.claims?.sub);
}

export async function exigirUsuario(): Promise<Usuario> {
  const usuario = await obterUsuario();
  if (!usuario) redirect("/login");
  return usuario;
}

export async function exigirAdmin(): Promise<Usuario> {
  const usuario = await exigirUsuario();
  if (usuario.papel !== "admin") redirect("/");
  return usuario;
}
