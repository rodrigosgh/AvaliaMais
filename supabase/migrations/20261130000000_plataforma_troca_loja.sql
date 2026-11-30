-- =====================================================================
-- Plataforma: conta master invisível para as lojas, edição da
-- configuração de qualquer loja e troca da loja em operação.
-- =====================================================================

create function privado.usuario_eh_superadmin(p_usuario uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from privado.superadmins where usuario_id = p_usuario);
$$;

revoke execute on function privado.usuario_eh_superadmin(uuid) from public, anon;
grant execute on function privado.usuario_eh_superadmin(uuid) to authenticated;

-- Administradores das lojas não veem nem alteram contas da plataforma.
drop policy "perfis: o próprio, admin da loja e plataforma leem" on public.perfis;
drop policy "perfis: admin altera usuários da própria loja" on public.perfis;

create policy "perfis: o próprio, admin da loja e plataforma leem"
  on public.perfis for select to authenticated
  using (
    id = (select auth.uid())
    or ((select privado.eh_admin())
        and loja_id = (select privado.minha_loja())
        and not privado.usuario_eh_superadmin(id))
    or (select privado.eh_superadmin())
  );

create policy "perfis: admin altera usuários da própria loja"
  on public.perfis for update to authenticated
  using ((select privado.eh_admin())
         and loja_id = (select privado.minha_loja())
         and not privado.usuario_eh_superadmin(id))
  with check ((select privado.eh_admin())
              and loja_id = (select privado.minha_loja())
              and not privado.usuario_eh_superadmin(id));

-- A conta master não conta como administrador de nenhuma loja e pode
-- trocar de loja livremente.
create or replace function public.garantir_um_admin()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if privado.usuario_eh_superadmin(old.id) then
    return new;
  end if;
  if old.papel = 'admin' and old.loja_id is not null
     and (new.papel <> 'admin' or new.loja_id is distinct from old.loja_id)
     and not exists (
       select 1 from public.perfis p
       where p.papel = 'admin' and p.loja_id = old.loja_id and p.id <> old.id
         and not privado.usuario_eh_superadmin(p.id)
     ) then
    raise exception 'A loja precisa de pelo menos um administrador.';
  end if;
  return new;
end;
$$;

-- A plataforma pode alterar a configuração (margens, depreciações) de qualquer loja.
drop policy "configuracao: admin da loja altera" on public.configuracao;
create policy "configuracao: admin da loja ou plataforma altera"
  on public.configuracao for update to authenticated
  using (((select privado.eh_admin()) and loja_id = (select privado.minha_loja()))
         or (select privado.eh_superadmin()))
  with check (((select privado.eh_admin()) and loja_id = (select privado.minha_loja()))
              or (select privado.eh_superadmin()));

-- Troca a loja em que a conta master está operando (entra como admin).
-- Fica registrada no histórico de acessos da loja, visível a ela.
create function public.plataforma_trocar_loja(p_loja uuid)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_atual uuid;
begin
  perform privado.exigir_superadmin();
  if not exists (select 1 from public.lojas where id = p_loja) then
    raise exception 'Loja não encontrada.';
  end if;
  select loja_id into v_atual from public.perfis where id = v_usuario;
  if v_atual is not distinct from p_loja then
    return;
  end if;

  update public.perfis set loja_id = p_loja, papel = 'admin' where id = v_usuario;

  insert into public.acessos_suporte (usuario_id, usuario_email, loja_id, motivo)
  values (
    v_usuario,
    coalesce((select email from public.perfis where id = v_usuario), ''),
    p_loja,
    'Entrou na loja pela plataforma (acesso completo de administrador)'
  );
end;
$$;

revoke execute on function public.plataforma_trocar_loja(uuid) from public, anon;
grant execute on function public.plataforma_trocar_loja(uuid) to authenticated;

-- Contagens do painel sem a conta master.
create or replace function public.plataforma_lojas()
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
         (select count(*) from public.perfis p
           where p.loja_id = l.id and not privado.usuario_eh_superadmin(p.id)),
         (select count(*) from public.perfis p
           where p.loja_id = l.id and p.papel = 'admin' and not privado.usuario_eh_superadmin(p.id)),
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
