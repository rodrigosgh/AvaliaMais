/**
 * URL do projeto e chave publicável do Supabase.
 *
 * Ambas são públicas por definição (vão para o navegador): a segurança dos
 * dados é garantida pelo login e pelas regras de Row Level Security do banco.
 * Os valores padrão podem ser sobrescritos por variáveis de ambiente.
 * NUNCA coloque aqui a secret key / service_role.
 */
export const SUPABASE_URL =
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "https://ipxnoxmfrfnskubotxfe.supabase.co";

export const SUPABASE_PUBLISHABLE_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ??
  "sb_publishable_KvpsfUynT4sToW97hvhzLg_ZiDSvwzp";
