-- =====================================================================
-- Histórico de avaliações
--
-- O valor de compra é SEMPRE calculado pelo banco no momento da
-- gravação, a partir do preço e da configuração vigentes. O cliente
-- envia apenas modelo, armazenamento, respostas e dados opcionais do
-- cliente; qualquer outro valor enviado é ignorado ou rejeitado.
-- A lógica espelha src/lib/avaliacao/calculo.ts.
-- =====================================================================

create function privado.calcular_avaliacao(
  p_preco numeric,
  p_respostas jsonb,
  p_config jsonb
)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
  v_aspecto jsonb;
  v_verificacao jsonb;
  v_nota text;
  v_resposta jsonb;
  v_percentual numeric;
  v_itens jsonb := '[]'::jsonb;
  v_motivos jsonb := '[]'::jsonb;
  v_bruta numeric := 0;
  v_aplicada numeric;
  v_revenda numeric;
  v_oferta_bruta numeric;
  v_passo numeric;
  v_oferta numeric;
  v_status text := 'aprovada';
  v_regras jsonb := p_config -> 'regras';
  v_custo numeric := (p_config -> 'regras' ->> 'custoFixo')::numeric;
begin
  if p_preco is null or p_preco <= 0 then
    raise exception 'Preço base inválido.';
  end if;

  for v_aspecto in select * from jsonb_array_elements(p_config -> 'aspectos') loop
    v_nota := p_respostas -> 'notas' ->> (v_aspecto ->> 'id');
    if v_nota is null or v_nota not in ('1', '2', '3', '4', '5') then
      raise exception 'Avaliação incompleta: %', v_aspecto ->> 'nome';
    end if;
    v_percentual := (v_aspecto -> 'depreciacao' ->> v_nota)::numeric;
    if v_percentual > 0 then
      v_itens := v_itens || jsonb_build_object(
        'id', v_aspecto ->> 'id',
        'descricao', v_aspecto ->> 'nome',
        'nota', v_nota::int,
        'percentual', v_percentual
      );
      v_bruta := v_bruta + v_percentual;
    end if;
  end loop;

  for v_verificacao in select * from jsonb_array_elements(p_config -> 'verificacoes') loop
    v_resposta := p_respostas -> 'verificacoes' -> (v_verificacao ->> 'id');
    if v_resposta is null or jsonb_typeof(v_resposta) <> 'boolean' then
      raise exception 'Avaliação incompleta: %', v_verificacao ->> 'pergunta';
    end if;
    if v_resposta = v_verificacao -> 'respostaProblema' then
      if (v_verificacao ->> 'impedeCompra')::boolean then
        v_motivos := v_motivos || to_jsonb(
          coalesce(nullif(v_verificacao ->> 'observacao', ''), v_verificacao ->> 'pergunta')
        );
      end if;
      v_percentual := (v_verificacao ->> 'depreciacao')::numeric;
      if v_percentual > 0 then
        v_itens := v_itens || jsonb_build_object(
          'id', v_verificacao ->> 'id',
          'descricao', v_verificacao ->> 'pergunta',
          'percentual', v_percentual
        );
        v_bruta := v_bruta + v_percentual;
      end if;
    end if;
  end loop;

  v_aplicada := least(v_bruta, (v_regras ->> 'depreciacaoMaxima')::numeric);
  v_revenda := round(p_preco * (1 - v_aplicada / 100), 2);
  v_oferta_bruta := round(
    v_revenda * (1 - (v_regras ->> 'margemLucro')::numeric / 100) - v_custo, 2
  );
  v_passo := (v_regras ->> 'arredondamento')::numeric;
  if v_passo is null or v_passo <= 0 then
    v_passo := 1;
  end if;
  v_oferta := greatest(0, floor(v_oferta_bruta / v_passo) * v_passo);

  if jsonb_array_length(v_motivos) > 0 then
    v_status := 'bloqueada';
    v_oferta := 0;
  elsif v_oferta < (v_regras ->> 'ofertaMinima')::numeric then
    v_status := 'abaixo-do-minimo';
  end if;

  return jsonb_build_object(
    'status', v_status,
    'motivosBloqueio', v_motivos,
    'itens', v_itens,
    'depreciacaoBruta', v_bruta,
    'depreciacaoAplicada', v_aplicada,
    'precoBase', p_preco,
    'valorRevenda', v_revenda,
    'oferta', v_oferta,
    'lucroEstimado', round(v_revenda - v_oferta - v_custo, 2)
  );
end;
$$;

revoke execute on function privado.calcular_avaliacao(numeric, jsonb, jsonb)
  from public, anon, authenticated;

-- ---------------------------------------------------------------------
-- Tabela
-- ---------------------------------------------------------------------
create table public.avaliacoes (
  id uuid primary key default gen_random_uuid(),
  numero bigint generated always as identity unique,
  criado_em timestamptz not null default now(),
  atendente_id uuid references auth.users (id) on delete set null,
  atendente_nome text not null,
  modelo_id text references public.modelos (id) on delete set null,
  armazenamento_gb integer not null,
  aparelho text not null,
  preco_base numeric(10, 2) not null,
  respostas jsonb not null check (
    jsonb_typeof(respostas) = 'object' and pg_column_size(respostas) < 16384
  ),
  resultado jsonb not null,
  configuracao jsonb not null,
  oferta numeric(10, 2) not null,
  status text not null check (status in ('aprovada', 'abaixo-do-minimo', 'bloqueada')),
  situacao text not null default 'pendente'
    check (situacao in ('pendente', 'aceita', 'recusada')),
  cliente_nome text check (char_length(cliente_nome) between 1 and 100),
  cliente_telefone text check (cliente_telefone ~ '^[0-9]{10,11}$'),
  imei text check (imei ~ '^[0-9]{15}$'),
  observacoes text check (char_length(observacoes) <= 500),
  atualizado_em timestamptz not null default now(),
  atualizado_por uuid references auth.users (id) on delete set null
);

comment on table public.avaliacoes is
  'Avaliações registradas. Valores calculados pelo banco (gatilho preparar_avaliacao).';

create index avaliacoes_criado_em_idx on public.avaliacoes (criado_em desc);
create index avaliacoes_atendente_idx on public.avaliacoes (atendente_id, criado_em desc);

-- ---------------------------------------------------------------------
-- Gatilho: preenche e calcula tudo no momento da gravação
-- ---------------------------------------------------------------------
create function privado.preparar_avaliacao()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_usuario uuid := (select auth.uid());
  v_nome text;
  v_modelo record;
  v_config jsonb;
  v_resultado jsonb;
begin
  if v_usuario is null then
    raise exception 'Usuário não autenticado.';
  end if;

  select nome into v_nome from public.perfis where id = v_usuario;
  if v_nome is null then
    raise exception 'Perfil de usuário não encontrado.';
  end if;

  select m.marca, m.nome, v.preco_base
    into v_modelo
    from public.modelos m
    join public.variantes v on v.modelo_id = m.id
   where m.id = new.modelo_id
     and v.armazenamento_gb = new.armazenamento_gb
     and m.ativo;
  if not found then
    raise exception 'Modelo ou armazenamento indisponível.';
  end if;

  select dados into v_config from public.configuracao where id = 1;
  v_resultado := privado.calcular_avaliacao(v_modelo.preco_base, new.respostas, v_config);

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
  new.preco_base := v_modelo.preco_base;
  new.configuracao := v_config;
  new.resultado := v_resultado;
  new.oferta := (v_resultado ->> 'oferta')::numeric;
  new.status := v_resultado ->> 'status';
  return new;
end;
$$;

revoke execute on function privado.preparar_avaliacao() from public, anon, authenticated;

create trigger preparar_avaliacao
  before insert on public.avaliacoes
  for each row execute function privado.preparar_avaliacao();

create function privado.auditar_avaliacao()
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

revoke execute on function privado.auditar_avaliacao() from public, anon, authenticated;

create trigger auditar_avaliacao
  before update on public.avaliacoes
  for each row execute function privado.auditar_avaliacao();

-- ---------------------------------------------------------------------
-- Acesso
-- ---------------------------------------------------------------------
alter table public.avaliacoes enable row level security;

create policy "avaliacoes: atendente lê as próprias; admin lê todas"
  on public.avaliacoes for select to authenticated
  using (atendente_id = (select auth.uid()) or (select privado.eh_admin()));

create policy "avaliacoes: usuários logados registram"
  on public.avaliacoes for insert to authenticated
  with check (atendente_id = (select auth.uid()));

create policy "avaliacoes: atendente atualiza as próprias; admin todas"
  on public.avaliacoes for update to authenticated
  using (atendente_id = (select auth.uid()) or (select privado.eh_admin()))
  with check (atendente_id = (select auth.uid()) or (select privado.eh_admin()));

-- Só estes campos podem ser enviados; o restante é preenchido pelo gatilho.
-- Não há exclusão: o histórico é permanente para fins de auditoria.
revoke all on public.avaliacoes from authenticated;
grant select on public.avaliacoes to authenticated;
grant insert (modelo_id, armazenamento_gb, respostas, cliente_nome,
              cliente_telefone, imei, observacoes)
  on public.avaliacoes to authenticated;
grant update (situacao, observacoes) on public.avaliacoes to authenticated;
