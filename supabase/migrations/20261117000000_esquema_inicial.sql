-- =====================================================================
-- Avalia Mais: esquema inicial
-- Perfis de usuário (admin/atendente), configuração de depreciação e
-- catálogo de modelos. Todas as tabelas usam Row Level Security.
-- =====================================================================

-- Usuários anônimos (não logados) não acessam nada no schema public.
revoke all on all tables in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke execute on functions from public, anon;

-- ---------------------------------------------------------------------
-- Perfis
-- ---------------------------------------------------------------------
create type public.papel_usuario as enum ('admin', 'atendente');

create table public.perfis (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  nome text not null check (char_length(nome) between 1 and 100),
  papel public.papel_usuario not null default 'atendente',
  criado_em timestamptz not null default now()
);

comment on table public.perfis is 'Perfil e papel (admin/atendente) de cada usuário.';

-- Verifica se o usuário logado é administrador.
create function public.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfis
    where id = (select auth.uid()) and papel = 'admin'
  );
$$;

revoke execute on function public.eh_admin() from public, anon;
grant execute on function public.eh_admin() to authenticated;

alter table public.perfis enable row level security;

create policy "perfis: usuário lê o próprio; admin lê todos"
  on public.perfis for select to authenticated
  using (id = (select auth.uid()) or (select public.eh_admin()));

create policy "perfis: somente admin altera"
  on public.perfis for update to authenticated
  using ((select public.eh_admin()))
  with check ((select public.eh_admin()));

-- Perfis são criados apenas pelo gatilho abaixo; só nome e papel são editáveis.
revoke insert, update, delete on public.perfis from authenticated;
grant update (nome, papel) on public.perfis to authenticated;

-- Cria o perfil automaticamente quando um usuário é cadastrado no Auth.
create function public.criar_perfil_novo_usuario()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.perfis (id, email, nome)
  values (
    new.id,
    coalesce(new.email, ''),
    left(coalesce(nullif(trim(new.raw_user_meta_data ->> 'nome'), ''),
                  split_part(coalesce(new.email, 'usuario'), '@', 1)), 100)
  );
  return new;
end;
$$;

revoke execute on function public.criar_perfil_novo_usuario() from public, anon, authenticated;

create trigger ao_criar_usuario
  after insert on auth.users
  for each row execute function public.criar_perfil_novo_usuario();

-- Impede que o sistema fique sem nenhum administrador.
create function public.garantir_um_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.papel = 'admin' and new.papel <> 'admin'
     and not exists (
       select 1 from public.perfis where papel = 'admin' and id <> old.id
     ) then
    raise exception 'O sistema precisa de pelo menos um administrador.';
  end if;
  return new;
end;
$$;

revoke execute on function public.garantir_um_admin() from public, anon, authenticated;

create trigger garantir_um_admin
  before update of papel on public.perfis
  for each row execute function public.garantir_um_admin();

-- Usuários que já existiam antes desta migração.
insert into public.perfis (id, email, nome)
select id, coalesce(email, ''), left(split_part(coalesce(email, 'usuario'), '@', 1), 100)
from auth.users
on conflict (id) do nothing;

-- ---------------------------------------------------------------------
-- Auditoria: registra quando e quem alterou cada linha.
-- ---------------------------------------------------------------------
create function public.registrar_alteracao()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.atualizado_em := now();
  new.atualizado_por := (select auth.uid());
  return new;
end;
$$;

revoke execute on function public.registrar_alteracao() from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Configuração de depreciação (linha única)
-- ---------------------------------------------------------------------
create table public.configuracao (
  id smallint primary key default 1 check (id = 1),
  dados jsonb not null check (jsonb_typeof(dados) = 'object'),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users (id) on delete set null
);

comment on table public.configuracao is 'Regras de depreciação e de preço (validadas pela aplicação).';

alter table public.configuracao enable row level security;

create policy "configuracao: usuários logados leem"
  on public.configuracao for select to authenticated
  using (true);

create policy "configuracao: somente admin altera"
  on public.configuracao for update to authenticated
  using ((select public.eh_admin()))
  with check ((select public.eh_admin()));

revoke insert, update, delete on public.configuracao from authenticated;
grant update (dados) on public.configuracao to authenticated;

create trigger auditoria_configuracao
  before update on public.configuracao
  for each row execute function public.registrar_alteracao();

-- ---------------------------------------------------------------------
-- Catálogo de modelos
-- ---------------------------------------------------------------------
create table public.modelos (
  id text primary key check (id ~ '^[a-z0-9-]{1,80}$'),
  marca text not null check (char_length(marca) between 1 and 40),
  nome text not null check (char_length(nome) between 1 and 80),
  ano_lancamento smallint not null check (ano_lancamento between 2000 and 2100),
  ativo boolean not null default true,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users (id) on delete set null
);

create table public.variantes (
  modelo_id text not null references public.modelos (id) on delete cascade,
  armazenamento_gb integer not null check (armazenamento_gb between 1 and 16384),
  preco_base numeric(10, 2) not null check (preco_base > 0 and preco_base < 1000000),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users (id) on delete set null,
  primary key (modelo_id, armazenamento_gb)
);

comment on column public.variantes.preco_base is
  'Preço de revenda do aparelho seminovo em estado perfeito, em reais.';

alter table public.modelos enable row level security;
alter table public.variantes enable row level security;

create policy "modelos: usuários logados leem"
  on public.modelos for select to authenticated using (true);
create policy "modelos: admin insere"
  on public.modelos for insert to authenticated with check ((select public.eh_admin()));
create policy "modelos: admin altera"
  on public.modelos for update to authenticated
  using ((select public.eh_admin())) with check ((select public.eh_admin()));
create policy "modelos: admin exclui"
  on public.modelos for delete to authenticated using ((select public.eh_admin()));

create policy "variantes: usuários logados leem"
  on public.variantes for select to authenticated using (true);
create policy "variantes: admin insere"
  on public.variantes for insert to authenticated with check ((select public.eh_admin()));
create policy "variantes: admin altera"
  on public.variantes for update to authenticated
  using ((select public.eh_admin())) with check ((select public.eh_admin()));
create policy "variantes: admin exclui"
  on public.variantes for delete to authenticated using ((select public.eh_admin()));

create trigger auditoria_modelos
  before update on public.modelos
  for each row execute function public.registrar_alteracao();
create trigger auditoria_variantes
  before update on public.variantes
  for each row execute function public.registrar_alteracao();
