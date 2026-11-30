-- =====================================================================
-- Avalia Mais: várias lojas (multi-tenant)
--
-- * Cada loja tem a própria configuração, usuários, preços e histórico.
-- * O catálogo de modelos é global (mantido pela plataforma) e cada loja
--   pode ajustar preços, ocultar modelos e cadastrar modelos próprios.
-- * O isolamento entre lojas é garantido pelo banco (RLS): uma loja
--   nunca enxerga dados de outra.
-- * Administradores da plataforma (superadmins) têm visão geral de todas
--   as lojas. Dados pessoais dos clientes das lojas aparecem mascarados
--   e só são revelados por uma função que registra o acesso.
-- * Os dados existentes passam a pertencer à primeira loja: Cobre Mais.
-- =====================================================================

-- ---------------------------------------------------------------------
-- Lojas
-- ---------------------------------------------------------------------
create table public.lojas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (char_length(nome) between 1 and 80),
  situacao text not null default 'teste'
    check (situacao in ('teste', 'ativa', 'suspensa')),
  teste_ate timestamptz,
  -- Contador da numeração própria das avaliações (#00001 em cada loja).
  ultimo_numero bigint not null default 0,
  criado_em timestamptz not null default now(),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users (id) on delete set null
);

comment on table public.lojas is 'Lojas clientes da plataforma.';

create trigger auditoria_lojas
  before update of nome, situacao, teste_ate on public.lojas
  for each row execute function public.registrar_alteracao();

-- Administradores da plataforma. Fica no schema privado: não é exposto
-- pela API e só pode ser alterado diretamente no banco.
create table privado.superadmins (
  usuario_id uuid primary key references auth.users (id) on delete cascade,
  criado_em timestamptz not null default now()
);

revoke all on privado.superadmins from public, anon, authenticated;

-- Configuração usada como ponto de partida para novas lojas.
create table privado.configuracao_padrao (
  id smallint primary key default 1 check (id = 1),
  dados jsonb not null check (jsonb_typeof(dados) = 'object')
);

revoke all on privado.configuracao_padrao from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Perfis passam a pertencer a uma loja
-- ---------------------------------------------------------------------
alter table public.perfis
  add column loja_id uuid references public.lojas (id) on delete restrict;

create index perfis_loja_idx on public.perfis (loja_id);

-- ---------------------------------------------------------------------
-- Funções de autorização
-- ---------------------------------------------------------------------
create function privado.minha_loja()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select loja_id from public.perfis where id = (select auth.uid());
$$;

create function privado.eh_superadmin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from privado.superadmins where usuario_id = (select auth.uid())
  );
$$;

-- Administrador da PRÓPRIA loja.
create or replace function privado.eh_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.perfis
    where id = (select auth.uid()) and papel = 'admin' and loja_id is not null
  );
$$;

revoke execute on function privado.minha_loja() from public, anon;
revoke execute on function privado.eh_superadmin() from public, anon;
grant execute on function privado.minha_loja() to authenticated;
grant execute on function privado.eh_superadmin() to authenticated;

-- ---------------------------------------------------------------------
-- Migração dos dados existentes para a loja "Cobre Mais"
-- ---------------------------------------------------------------------
do $$
declare
  v_loja uuid;
begin
  insert into public.lojas (nome, situacao, ultimo_numero)
  values ('Cobre Mais', 'ativa',
          coalesce((select max(numero) from public.avaliacoes), 0))
  returning id into v_loja;

  update public.perfis set loja_id = v_loja;

  alter table public.configuracao add column loja_id uuid;
  update public.configuracao set loja_id = v_loja;

  alter table public.avaliacoes add column loja_id uuid;
  update public.avaliacoes set loja_id = v_loja;
end;
$$;

-- ---------------------------------------------------------------------
-- Configuração por loja
-- ---------------------------------------------------------------------
insert into privado.configuracao_padrao (id, dados)
select 1,
       (dados - 'loja') || jsonb_build_object('loja', jsonb_build_object(
         'nome', 'Nome da sua loja',
         'validadeDias', 3,
         'termos', 'Valor válido para o aparelho nas condições descritas nesta proposta, '
           || 'sujeito a nova análise caso sejam identificadas divergências. O pagamento é '
           || 'realizado após a conferência final, a remoção de contas e senhas do aparelho '
           || 'e a assinatura do termo de venda. O cliente declara ser o legítimo '
           || 'proprietário do aparelho e que ele não é produto de roubo, furto ou fraude.'
       ))
from public.configuracao
limit 1;

alter table public.configuracao drop constraint configuracao_pkey;
alter table public.configuracao drop column id;
alter table public.configuracao alter column loja_id set not null;
alter table public.configuracao add primary key (loja_id);
alter table public.configuracao
  add constraint configuracao_loja_fk
  foreign key (loja_id) references public.lojas (id) on delete cascade;

drop policy "configuracao: usuários logados leem" on public.configuracao;
drop policy "configuracao: somente admin altera" on public.configuracao;

create policy "configuracao: a própria loja e a plataforma leem"
  on public.configuracao for select to authenticated
  using (loja_id = (select privado.minha_loja()) or (select privado.eh_superadmin()));

create policy "configuracao: admin da loja altera"
  on public.configuracao for update to authenticated
  using ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()))
  with check ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()));

-- ---------------------------------------------------------------------
-- Perfis: visibilidade por loja
-- ---------------------------------------------------------------------
drop policy "perfis: usuário lê o próprio; admin lê todos" on public.perfis;
drop policy "perfis: somente admin altera" on public.perfis;

create policy "perfis: o próprio, admin da loja e plataforma leem"
  on public.perfis for select to authenticated
  using (
    id = (select auth.uid())
    or ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()))
    or (select privado.eh_superadmin())
  );

create policy "perfis: admin altera usuários da própria loja"
  on public.perfis for update to authenticated
  using ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()))
  with check ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()));

-- Cada loja precisa manter pelo menos um administrador.
create or replace function public.garantir_um_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if old.papel = 'admin' and old.loja_id is not null
     and (new.papel <> 'admin' or new.loja_id is distinct from old.loja_id)
     and not exists (
       select 1 from public.perfis
       where papel = 'admin' and loja_id = old.loja_id and id <> old.id
     ) then
    raise exception 'A loja precisa de pelo menos um administrador.';
  end if;
  return new;
end;
$$;

drop trigger garantir_um_admin on public.perfis;
create trigger garantir_um_admin
  before update of papel, loja_id on public.perfis
  for each row execute function public.garantir_um_admin();

-- ---------------------------------------------------------------------
-- Lojas: acesso
-- ---------------------------------------------------------------------
alter table public.lojas enable row level security;

create policy "lojas: a própria loja e a plataforma leem"
  on public.lojas for select to authenticated
  using (id = (select privado.minha_loja()) or (select privado.eh_superadmin()));

create policy "lojas: somente a plataforma altera"
  on public.lojas for update to authenticated
  using ((select privado.eh_superadmin()))
  with check ((select privado.eh_superadmin()));

grant select on public.lojas to authenticated;
grant update (nome, situacao, teste_ate) on public.lojas to authenticated;

-- ---------------------------------------------------------------------
-- Catálogo: global + modelos próprios de cada loja
-- ---------------------------------------------------------------------
-- loja_id nulo = modelo do catálogo global, mantido pela plataforma.
alter table public.modelos
  add column loja_id uuid references public.lojas (id) on delete cascade;

create index modelos_loja_idx on public.modelos (loja_id);

create function privado.pode_ver_modelo(p_modelo text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.modelos m
    where m.id = p_modelo
      and (m.loja_id is null
           or m.loja_id = (select privado.minha_loja())
           or (select privado.eh_superadmin()))
  );
$$;

create function privado.pode_editar_modelo(p_modelo text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.modelos m
    where m.id = p_modelo
      and ((m.loja_id is null and (select privado.eh_superadmin()))
           or (m.loja_id = (select privado.minha_loja()) and (select privado.eh_admin())))
  );
$$;

revoke execute on function privado.pode_ver_modelo(text) from public, anon;
revoke execute on function privado.pode_editar_modelo(text) from public, anon;
grant execute on function privado.pode_ver_modelo(text) to authenticated;
grant execute on function privado.pode_editar_modelo(text) to authenticated;

drop policy "modelos: usuários logados leem" on public.modelos;
drop policy "modelos: admin insere" on public.modelos;
drop policy "modelos: admin altera" on public.modelos;
drop policy "modelos: admin exclui" on public.modelos;

create policy "modelos: catálogo global e modelos da própria loja"
  on public.modelos for select to authenticated
  using (
    loja_id is null
    or loja_id = (select privado.minha_loja())
    or (select privado.eh_superadmin())
  );

create policy "modelos: plataforma (global) ou admin (da loja) insere"
  on public.modelos for insert to authenticated
  with check (
    (loja_id is null and (select privado.eh_superadmin()))
    or (loja_id = (select privado.minha_loja()) and (select privado.eh_admin()))
  );

create policy "modelos: plataforma (global) ou admin (da loja) altera"
  on public.modelos for update to authenticated
  using (
    (loja_id is null and (select privado.eh_superadmin()))
    or (loja_id = (select privado.minha_loja()) and (select privado.eh_admin()))
  )
  with check (
    (loja_id is null and (select privado.eh_superadmin()))
    or (loja_id = (select privado.minha_loja()) and (select privado.eh_admin()))
  );

create policy "modelos: plataforma (global) ou admin (da loja) exclui"
  on public.modelos for delete to authenticated
  using (
    (loja_id is null and (select privado.eh_superadmin()))
    or (loja_id = (select privado.minha_loja()) and (select privado.eh_admin()))
  );

-- O dono do modelo não pode ser trocado depois de criado.
revoke update on public.modelos from authenticated;
grant update (marca, nome, ano_lancamento, ativo) on public.modelos to authenticated;

drop policy "variantes: usuários logados leem" on public.variantes;
drop policy "variantes: admin insere" on public.variantes;
drop policy "variantes: admin altera" on public.variantes;
drop policy "variantes: admin exclui" on public.variantes;

create policy "variantes: de modelos visíveis"
  on public.variantes for select to authenticated
  using ((select privado.pode_ver_modelo(modelo_id)));

create policy "variantes: quem edita o modelo insere"
  on public.variantes for insert to authenticated
  with check ((select privado.pode_editar_modelo(modelo_id)));

create policy "variantes: quem edita o modelo altera"
  on public.variantes for update to authenticated
  using ((select privado.pode_editar_modelo(modelo_id)))
  with check ((select privado.pode_editar_modelo(modelo_id)));

create policy "variantes: quem edita o modelo exclui"
  on public.variantes for delete to authenticated
  using ((select privado.pode_editar_modelo(modelo_id)));

revoke update on public.variantes from authenticated;
grant update (preco_base) on public.variantes to authenticated;

comment on column public.variantes.preco_base is
  'Preço de referência (seminovo em estado perfeito). Cada loja pode ajustar em precos_loja.';

-- Preço praticado por cada loja nos modelos do catálogo global.
create table public.precos_loja (
  loja_id uuid not null references public.lojas (id) on delete cascade,
  modelo_id text not null,
  armazenamento_gb integer not null,
  preco numeric(10, 2) not null check (preco > 0 and preco < 1000000),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users (id) on delete set null,
  primary key (loja_id, modelo_id, armazenamento_gb),
  foreign key (modelo_id, armazenamento_gb)
    references public.variantes (modelo_id, armazenamento_gb) on delete cascade
);

create trigger auditoria_precos_loja
  before update on public.precos_loja
  for each row execute function public.registrar_alteracao();

-- Modelos do catálogo global que a loja escolheu não usar.
create table public.modelos_ocultos (
  loja_id uuid not null references public.lojas (id) on delete cascade,
  modelo_id text not null references public.modelos (id) on delete cascade,
  criado_em timestamptz not null default now(),
  primary key (loja_id, modelo_id)
);

alter table public.precos_loja enable row level security;
alter table public.modelos_ocultos enable row level security;

create policy "precos_loja: a própria loja e a plataforma leem"
  on public.precos_loja for select to authenticated
  using (loja_id = (select privado.minha_loja()) or (select privado.eh_superadmin()));
create policy "precos_loja: admin da loja insere"
  on public.precos_loja for insert to authenticated
  with check ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()));
create policy "precos_loja: admin da loja altera"
  on public.precos_loja for update to authenticated
  using ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()))
  with check ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()));
create policy "precos_loja: admin da loja exclui"
  on public.precos_loja for delete to authenticated
  using ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()));

create policy "modelos_ocultos: a própria loja e a plataforma leem"
  on public.modelos_ocultos for select to authenticated
  using (loja_id = (select privado.minha_loja()) or (select privado.eh_superadmin()));
create policy "modelos_ocultos: admin da loja insere"
  on public.modelos_ocultos for insert to authenticated
  with check ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()));
create policy "modelos_ocultos: admin da loja exclui"
  on public.modelos_ocultos for delete to authenticated
  using ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()));

grant select, insert, update, delete on public.precos_loja to authenticated;
grant select, insert, delete on public.modelos_ocultos to authenticated;

-- ---------------------------------------------------------------------
-- Avaliações por loja, com numeração própria
-- ---------------------------------------------------------------------
alter table public.avaliacoes alter column loja_id set not null;
alter table public.avaliacoes
  add constraint avaliacoes_loja_fk
  foreign key (loja_id) references public.lojas (id) on delete restrict;

alter table public.avaliacoes alter column numero drop identity;
alter table public.avaliacoes drop constraint avaliacoes_numero_key;
alter table public.avaliacoes
  add constraint avaliacoes_loja_numero_key unique (loja_id, numero);

drop index public.avaliacoes_criado_em_idx;
create index avaliacoes_loja_criado_em_idx on public.avaliacoes (loja_id, criado_em desc);

create or replace function privado.preparar_avaliacao()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_nome text;
  v_loja uuid;
  v_situacao text;
  v_teste_ate timestamptz;
  v_modelo record;
  v_config jsonb;
  v_resultado jsonb;
begin
  if v_usuario is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select nome, loja_id into v_nome, v_loja from public.perfis where id = v_usuario;
  if v_nome is null then
    raise exception 'Perfil de usuário não encontrado.';
  end if;
  if v_loja is null then
    raise exception 'Seu usuário ainda não está vinculado a uma loja.';
  end if;

  select situacao, teste_ate into v_situacao, v_teste_ate
    from public.lojas where id = v_loja;
  if v_situacao = 'suspensa' then
    raise exception 'O acesso desta loja está suspenso. Fale com o suporte do Avalia Mais.';
  end if;
  if v_situacao = 'teste' and v_teste_ate is not null and v_teste_ate < now() then
    raise exception 'O período de teste desta loja terminou. Fale com o suporte do Avalia Mais.';
  end if;

  select m.marca, m.nome, coalesce(p.preco, v.preco_base) as preco
    into v_modelo
    from public.modelos m
    join public.variantes v on v.modelo_id = m.id
    left join public.precos_loja p
      on p.loja_id = v_loja
     and p.modelo_id = v.modelo_id
     and p.armazenamento_gb = v.armazenamento_gb
   where m.id = new.modelo_id
     and v.armazenamento_gb = new.armazenamento_gb
     and m.ativo
     and (m.loja_id is null or m.loja_id = v_loja)
     and not exists (
       select 1 from public.modelos_ocultos o
       where o.loja_id = v_loja and o.modelo_id = m.id
     );
  if not found then
    raise exception 'Modelo ou armazenamento indisponível.';
  end if;

  select dados into v_config from public.configuracao where loja_id = v_loja;
  if v_config is null then
    raise exception 'A loja ainda não tem configuração de avaliação.';
  end if;
  v_resultado := privado.calcular_avaliacao(v_modelo.preco, new.respostas, v_config);

  -- Numeração sequencial por loja; o UPDATE trava a linha da loja e
  -- evita números repetidos em gravações simultâneas.
  update public.lojas set ultimo_numero = ultimo_numero + 1
   where id = v_loja
   returning ultimo_numero into new.numero;

  new.loja_id := v_loja;
  new.atendente_id := v_usuario;
  new.atendente_nome := v_nome;
  new.criado_em := now();
  new.atualizado_em := now();
  new.atualizado_por := v_usuario;
  new.situacao := 'pendente';
  new.aparelho := v_modelo.marca || ' ' || v_modelo.nome || ' · ' ||
    case when new.armazenamento_gb >= 1024
         then (new.armazenamento_gb / 1024)::text || ' TB'
         else new.armazenamento_gb::text || ' GB' end;
  new.preco_base := v_modelo.preco;
  new.configuracao := v_config;
  new.resultado := v_resultado;
  new.oferta := (v_resultado ->> 'oferta')::numeric;
  new.status := v_resultado ->> 'status';
  return new;
end;
$$;

-- O gatilho de auditoria não deve permitir mover a avaliação de loja
-- nem alterar o número (as colunas também não têm GRANT de update).
drop policy "avaliacoes: atendente lê as próprias; admin lê todas" on public.avaliacoes;
drop policy "avaliacoes: usuários logados registram" on public.avaliacoes;
drop policy "avaliacoes: atendente atualiza as próprias; admin todas" on public.avaliacoes;

-- A plataforma NÃO lê esta tabela diretamente: usa funções que mascaram
-- os dados pessoais dos clientes (ver plataforma_avaliacoes).
create policy "avaliacoes: atendente lê as próprias; admin lê as da loja"
  on public.avaliacoes for select to authenticated
  using (
    loja_id = (select privado.minha_loja())
    and (atendente_id = (select auth.uid()) or (select privado.eh_admin()))
  );

create policy "avaliacoes: usuários da loja registram"
  on public.avaliacoes for insert to authenticated
  with check (
    atendente_id = (select auth.uid()) and loja_id = (select privado.minha_loja())
  );

create policy "avaliacoes: atendente atualiza as próprias; admin as da loja"
  on public.avaliacoes for update to authenticated
  using (
    loja_id = (select privado.minha_loja())
    and (atendente_id = (select auth.uid()) or (select privado.eh_admin()))
  )
  with check (
    loja_id = (select privado.minha_loja())
    and (atendente_id = (select auth.uid()) or (select privado.eh_admin()))
  );

-- ---------------------------------------------------------------------
-- Registro de acessos da plataforma a dados pessoais (LGPD)
-- ---------------------------------------------------------------------
create table public.acessos_suporte (
  id bigint generated always as identity primary key,
  criado_em timestamptz not null default now(),
  usuario_id uuid references auth.users (id) on delete set null,
  usuario_email text not null,
  loja_id uuid not null references public.lojas (id) on delete cascade,
  avaliacao_id uuid references public.avaliacoes (id) on delete set null,
  avaliacao_numero bigint,
  motivo text not null check (char_length(motivo) between 3 and 200)
);

comment on table public.acessos_suporte is
  'Cada vez que a plataforma revela dados pessoais de clientes de uma loja.';

create index acessos_suporte_loja_idx on public.acessos_suporte (loja_id, criado_em desc);

alter table public.acessos_suporte enable row level security;

-- A loja também pode consultar quem acessou os dados dela (transparência).
create policy "acessos_suporte: plataforma e admin da loja leem"
  on public.acessos_suporte for select to authenticated
  using (
    (select privado.eh_superadmin())
    or ((select privado.eh_admin()) and loja_id = (select privado.minha_loja()))
  );

-- Inserido somente pela função plataforma_revelar_avaliacao.
grant select on public.acessos_suporte to authenticated;

-- ---------------------------------------------------------------------
-- Mascaramento
-- ---------------------------------------------------------------------
create function privado.mascarar_nome(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p is null then null else
    (select string_agg(left(parte, 1) || '***', ' ')
       from unnest(string_to_array(trim(p), ' ')) as parte
      where parte <> '')
  end;
$$;

create function privado.mascarar_telefone(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p is null then null
    else '(' || left(p, 2) || ') ' || repeat('*', char_length(p) - 6) || '-' || right(p, 4)
  end;
$$;

create function privado.mascarar_imei(p text)
returns text
language sql
immutable
set search_path = ''
as $$
  select case when p is null then null else repeat('*', 11) || right(p, 4) end;
$$;

revoke execute on function privado.mascarar_nome(text) from public, anon, authenticated;
revoke execute on function privado.mascarar_telefone(text) from public, anon, authenticated;
revoke execute on function privado.mascarar_imei(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Funções da aplicação
-- ---------------------------------------------------------------------

-- Dados de acesso do usuário logado (perfil, loja e se é da plataforma).
create function public.meu_acesso()
returns table (
  id uuid,
  email text,
  nome text,
  papel public.papel_usuario,
  loja_id uuid,
  loja_nome text,
  loja_situacao text,
  loja_teste_ate timestamptz,
  superadmin boolean
)
language sql
stable
security invoker
set search_path = ''
as $$
  select p.id, p.email, p.nome, p.papel, p.loja_id, l.nome, l.situacao, l.teste_ate,
         (select privado.eh_superadmin())
    from public.perfis p
    left join public.lojas l on l.id = p.loja_id
   where p.id = (select auth.uid());
$$;

revoke execute on function public.meu_acesso() from public, anon;
grant execute on function public.meu_acesso() to authenticated;

create function privado.exigir_superadmin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not (select privado.eh_superadmin()) then
    raise exception 'Acesso restrito à administração da plataforma.'
      using errcode = '42501';
  end if;
end;
$$;

revoke execute on function privado.exigir_superadmin() from public, anon;
grant execute on function privado.exigir_superadmin() to authenticated;

-- Visão geral de todas as lojas.
create function public.plataforma_lojas()
returns table (
  id uuid,
  nome text,
  situacao text,
  teste_ate timestamptz,
  criado_em timestamptz,
  usuarios bigint,
  admins bigint,
  avaliacoes_total bigint,
  avaliacoes_30d bigint,
  compras_30d bigint,
  valor_compras_30d numeric,
  ultima_avaliacao timestamptz,
  modelos_proprios bigint,
  precos_ajustados bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform privado.exigir_superadmin();
  return query
  select l.id, l.nome, l.situacao, l.teste_ate, l.criado_em,
         (select count(*) from public.perfis p where p.loja_id = l.id),
         (select count(*) from public.perfis p where p.loja_id = l.id and p.papel = 'admin'),
         (select count(*) from public.avaliacoes a where a.loja_id = l.id),
         (select count(*) from public.avaliacoes a
           where a.loja_id = l.id and a.criado_em > now() - interval '30 days'),
         (select count(*) from public.avaliacoes a
           where a.loja_id = l.id and a.situacao = 'aceita'
             and a.criado_em > now() - interval '30 days'),
         (select coalesce(sum(a.oferta), 0) from public.avaliacoes a
           where a.loja_id = l.id and a.situacao = 'aceita'
             and a.criado_em > now() - interval '30 days'),
         (select max(a.criado_em) from public.avaliacoes a where a.loja_id = l.id),
         (select count(*) from public.modelos m where m.loja_id = l.id),
         (select count(*) from public.precos_loja pl where pl.loja_id = l.id)
    from public.lojas l
   order by l.nome;
end;
$$;

-- Avaliações de uma loja, com dados pessoais mascarados.
create function public.plataforma_avaliacoes(
  p_loja uuid,
  p_limite integer default 30,
  p_deslocamento integer default 0
)
returns table (
  id uuid,
  numero bigint,
  criado_em timestamptz,
  aparelho text,
  oferta numeric,
  status text,
  situacao text,
  atendente_nome text,
  cliente_nome text,
  cliente_telefone text,
  imei text,
  tem_observacoes boolean,
  total bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform privado.exigir_superadmin();
  return query
  select a.id, a.numero, a.criado_em, a.aparelho, a.oferta, a.status, a.situacao,
         a.atendente_nome,
         privado.mascarar_nome(a.cliente_nome),
         privado.mascarar_telefone(a.cliente_telefone),
         privado.mascarar_imei(a.imei),
         a.observacoes is not null,
         count(*) over ()
    from public.avaliacoes a
   where a.loja_id = p_loja
   order by a.criado_em desc
   limit least(greatest(p_limite, 1), 100)
  offset greatest(p_deslocamento, 0);
end;
$$;

-- Revela os dados pessoais de UMA avaliação e registra o acesso.
create function public.plataforma_revelar_avaliacao(p_avaliacao uuid, p_motivo text)
returns table (
  cliente_nome text,
  cliente_telefone text,
  imei text,
  observacoes text
)
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_avaliacao record;
  v_motivo text := trim(coalesce(p_motivo, ''));
begin
  perform privado.exigir_superadmin();
  if char_length(v_motivo) < 3 or char_length(v_motivo) > 200 then
    raise exception 'Informe o motivo do acesso (3 a 200 caracteres).';
  end if;

  select a.id, a.numero, a.loja_id, a.cliente_nome, a.cliente_telefone, a.imei, a.observacoes
    into v_avaliacao
    from public.avaliacoes a where a.id = p_avaliacao;
  if not found then
    raise exception 'Avaliação não encontrada.';
  end if;

  insert into public.acessos_suporte
    (usuario_id, usuario_email, loja_id, avaliacao_id, avaliacao_numero, motivo)
  values (
    (select auth.uid()),
    coalesce((select p.email from public.perfis p where p.id = (select auth.uid())), ''),
    v_avaliacao.loja_id, v_avaliacao.id, v_avaliacao.numero, v_motivo
  );

  return query select v_avaliacao.cliente_nome, v_avaliacao.cliente_telefone,
                      v_avaliacao.imei, v_avaliacao.observacoes;
end;
$$;

-- Cria uma loja com a configuração padrão.
create function public.plataforma_criar_loja(p_nome text, p_dias_teste integer default 14)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_nome text := trim(coalesce(p_nome, ''));
  v_loja uuid;
  v_config jsonb;
begin
  perform privado.exigir_superadmin();
  if char_length(v_nome) < 1 or char_length(v_nome) > 80 then
    raise exception 'Nome da loja inválido.';
  end if;
  if p_dias_teste is null or p_dias_teste < 0 or p_dias_teste > 365 then
    raise exception 'Período de teste inválido.';
  end if;

  insert into public.lojas (nome, situacao, teste_ate)
  values (v_nome,
          case when p_dias_teste = 0 then 'ativa' else 'teste' end,
          case when p_dias_teste = 0 then null else now() + make_interval(days => p_dias_teste) end)
  returning id into v_loja;

  select dados into v_config from privado.configuracao_padrao where id = 1;
  v_config := jsonb_set(v_config, '{loja,nome}', to_jsonb(v_nome));
  insert into public.configuracao (loja_id, dados) values (v_loja, v_config);

  return v_loja;
end;
$$;

-- Vincula um usuário a uma loja (ou move de loja) com o papel indicado.
create function public.plataforma_vincular_usuario(
  p_usuario uuid,
  p_loja uuid,
  p_papel public.papel_usuario
)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
begin
  perform privado.exigir_superadmin();
  if not exists (select 1 from public.lojas where id = p_loja) then
    raise exception 'Loja não encontrada.';
  end if;
  update public.perfis set loja_id = p_loja, papel = p_papel where id = p_usuario;
  if not found then
    raise exception 'Usuário não encontrado.';
  end if;
end;
$$;

revoke execute on function public.plataforma_lojas() from public, anon;
revoke execute on function public.plataforma_avaliacoes(uuid, integer, integer) from public, anon;
revoke execute on function public.plataforma_revelar_avaliacao(uuid, text) from public, anon;
revoke execute on function public.plataforma_criar_loja(text, integer) from public, anon;
revoke execute on function public.plataforma_vincular_usuario(uuid, uuid, public.papel_usuario) from public, anon;

grant execute on function public.plataforma_lojas() to authenticated;
grant execute on function public.plataforma_avaliacoes(uuid, integer, integer) to authenticated;
grant execute on function public.plataforma_revelar_avaliacao(uuid, text) to authenticated;
grant execute on function public.plataforma_criar_loja(text, integer) to authenticated;
grant execute on function public.plataforma_vincular_usuario(uuid, uuid, public.papel_usuario) to authenticated;
