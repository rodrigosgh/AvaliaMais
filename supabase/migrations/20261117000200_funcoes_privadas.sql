-- Move a função auxiliar de autorização para um schema não exposto pela API
-- (o PostgREST publica apenas o schema "public"). As políticas de RLS
-- referenciam a função pelo identificador interno e continuam funcionando.

create schema if not exists privado;

revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated;

alter function public.eh_admin() set schema privado;

revoke execute on function privado.eh_admin() from public, anon;
grant execute on function privado.eh_admin() to authenticated;
