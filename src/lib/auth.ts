import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { criarClienteServidor } from "./supabase/servidor";

export type Papel = "admin" | "atendente";
export type SituacaoLoja = "teste" | "ativa" | "suspensa";

export interface Loja {
  id: string;
  nome: string;
  situacao: SituacaoLoja;
  testeAte: string | null;
}

export interface Usuario {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
  loja: Loja;
  /** Administrador da plataforma (visão de todas as lojas). */
  superadmin: boolean;
}

interface LinhaAcesso {
  id: string;
  email: string;
  nome: string;
  papel: Papel;
  loja_id: string | null;
  loja_nome: string | null;
  loja_situacao: SituacaoLoja | null;
  loja_teste_ate: string | null;
  superadmin: boolean;
}

/**
 * Usuário logado, com a sessão validada no servidor.
 * Retorna null se não houver sessão válida, perfil ou loja vinculada.
 */
export const obterUsuario = cache(async (): Promise<Usuario | null> => {
  const supabase = await criarClienteServidor();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims?.sub) return null;

  const { data: linha } = await supabase.rpc("meu_acesso").maybeSingle<LinhaAcesso>();
  if (!linha || linha.id !== data.claims.sub || !linha.loja_id || !linha.loja_nome) return null;

  return {
    id: linha.id,
    email: linha.email,
    nome: linha.nome,
    papel: linha.papel === "admin" ? "admin" : "atendente",
    loja: {
      id: linha.loja_id,
      nome: linha.loja_nome,
      situacao: linha.loja_situacao ?? "teste",
      testeAte: linha.loja_teste_ate,
    },
    superadmin: linha.superadmin === true,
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
  if (usuario.papel !== "admin") redirect("/inicio");
  return usuario;
}

/** Administração da plataforma. O banco confere de novo em cada função. */
export async function exigirSuperadmin(): Promise<Usuario> {
  const usuario = await exigirUsuario();
  if (!usuario.superadmin) redirect("/inicio");
  return usuario;
}

/** Motivo pelo qual a loja não pode registrar avaliações (o banco também bloqueia). */
export function lojaBloqueada(loja: Loja): string | null {
  if (loja.situacao === "suspensa") return "O acesso desta loja está suspenso.";
  if (loja.situacao === "teste" && loja.testeAte && new Date(loja.testeAte) < new Date()) {
    return "O período de teste desta loja terminou.";
  }
  return null;
}
