-- Concede explicitamente os privilégios de tabela ao papel "authenticated".
-- Projetos novos do Supabase não expõem tabelas automaticamente; sem estes
-- GRANTs, até mesmo a leitura permitida pelas políticas de RLS é negada.
-- O que cada usuário pode ver ou alterar continua definido pelas políticas.

grant usage on schema public to authenticated;

grant select on public.perfis to authenticated;
grant update (nome, papel) on public.perfis to authenticated;

grant select on public.configuracao to authenticated;
grant update (dados) on public.configuracao to authenticated;

grant select, insert, update, delete on public.modelos to authenticated;
grant select, insert, update, delete on public.variantes to authenticated;
