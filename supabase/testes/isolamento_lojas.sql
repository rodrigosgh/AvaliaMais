-- =====================================================================
-- Testes de isolamento entre lojas (RLS) e do painel da plataforma.
--
-- Uso (nada é gravado: tudo roda dentro de uma transação desfeita):
--   npx supabase db query --remote --yes -f supabase/testes/isolamento_lojas.sql
-- Para testar uma migração ainda não aplicada, concatene-a antes deste
-- arquivo, entre o "begin" e os testes.
-- =====================================================================

create table public._testes (n serial, teste text, ok boolean, detalhe text);
grant all on public._testes to authenticated;
grant all on sequence public._testes_n_seq to authenticated;

create function public._ok(p_teste text, p_cond boolean, p_detalhe text default null)
returns void language sql as $$
  insert into public._testes (teste, ok, detalhe) values (p_teste, coalesce(p_cond, false), p_detalhe);
$$;

-- Respostas "tudo perfeito" para a configuração informada.
create function public._respostas(cfg jsonb)
returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'notas', (select coalesce(jsonb_object_agg(a ->> 'id', 5), '{}'::jsonb)
                from jsonb_array_elements(cfg -> 'aspectos') a),
    'verificacoes', (select coalesce(jsonb_object_agg(v ->> 'id', not (v ->> 'respostaProblema')::boolean), '{}'::jsonb)
                       from jsonb_array_elements(cfg -> 'verificacoes') v)
  );
$$;

create function public._como(p_usuario uuid)
returns void language sql as $$
  select set_config('request.jwt.claims',
    json_build_object('sub', p_usuario, 'role', 'authenticated')::text, true);
$$;

grant execute on function public._ok(text, boolean, text) to authenticated;
grant execute on function public._respostas(jsonb) to authenticated;
grant execute on function public._como(uuid) to authenticated;

-- Usuários fictícios:
--   SA = superadmin da plataforma (admin da Cobre Mais)
--   AT = atendente da Cobre Mais
--   BA = admin da loja B, BT = atendente da loja B, SL = sem loja
insert into auth.users (id, email, aud, role) values
  ('00000000-0000-4000-8000-0000000000a1', 'sa@teste.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000000a2', 'at@teste.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000000b1', 'ba@teste.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000000b2', 'bt@teste.invalid', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-8000-0000000000c1', 'sl@teste.invalid', 'authenticated', 'authenticated');

update public.perfis set loja_id = (select id from public.lojas where nome = 'Cobre Mais'),
                         papel = 'admin'
 where id = '00000000-0000-4000-8000-0000000000a1';
update public.perfis set loja_id = (select id from public.lojas where nome = 'Cobre Mais')
 where id = '00000000-0000-4000-8000-0000000000a2';
insert into privado.superadmins (usuario_id) values ('00000000-0000-4000-8000-0000000000a1');

-- ---------------------------------------------------------------------
-- Superadmin cria a loja B e vincula os usuários
-- ---------------------------------------------------------------------
set local role authenticated;
select public._como('00000000-0000-4000-8000-0000000000a1');

do $$
declare v_b uuid;
begin
  v_b := public.plataforma_criar_loja('Loja B Teste', 14);
  perform public.plataforma_vincular_usuario('00000000-0000-4000-8000-0000000000b1', v_b, 'admin');
  perform public.plataforma_vincular_usuario('00000000-0000-4000-8000-0000000000b2', v_b, 'atendente');
  perform public._ok('SA cria loja B em teste',
    (select situacao = 'teste' and teste_ate > now() from public.lojas where id = v_b));
  perform public._ok('loja B recebe configuração com o próprio nome',
    (select dados -> 'loja' ->> 'nome' = 'Loja B Teste' from public.configuracao where loja_id = v_b));
  perform public._ok('SA vê as 2 lojas no painel', (select count(*) = 2 from public.plataforma_lojas()));
  perform public._ok('SA vê usuário sem loja',
    exists (select 1 from public.perfis where id = '00000000-0000-4000-8000-0000000000c1' and loja_id is null));
end $$;

-- ---------------------------------------------------------------------
-- Atendente da loja B
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000b2');

do $$
declare v_cfg jsonb; v_num bigint; v_loja uuid; v_erro text;
begin
  perform public._ok('BT não vê avaliações da Cobre Mais', (select count(*) = 0 from public.avaliacoes));
  perform public._ok('BT vê só a configuração da própria loja', (select count(*) = 1 from public.configuracao));
  perform public._ok('BT vê só o próprio perfil', (select count(*) = 1 from public.perfis));
  perform public._ok('BT vê só a própria loja', (select count(*) = 1 from public.lojas));
  perform public._ok('BT vê o catálogo global', (select count(*) >= 39 from public.modelos where loja_id is null));
  perform public._ok('meu_acesso de BT: loja B, não superadmin',
    (select loja_nome = 'Loja B Teste' and not superadmin from public.meu_acesso()));

  select dados into v_cfg from public.configuracao;
  insert into public.avaliacoes (modelo_id, armazenamento_gb, respostas, cliente_nome, cliente_telefone, imei)
  values ('apple-iphone-13', 128, public._respostas(v_cfg), 'Maria Souza', '31987654321', '490154203237518')
  returning numero, loja_id into v_num, v_loja;
  perform public._ok('1ª avaliação da loja B recebe o nº 1', v_num = 1);
  perform public._ok('avaliação gravada na loja B', v_loja = (select id from public.lojas));

  update public.lojas set situacao = 'ativa';
  perform public._ok('BT não altera a situação da loja',
    (select situacao = 'teste' from public.lojas));

  begin
    perform public.plataforma_lojas();
    perform public._ok('BT não acessa o painel da plataforma', false);
  exception when others then
    perform public._ok('BT não acessa o painel da plataforma', true);
  end;

  begin
    insert into public.precos_loja (loja_id, modelo_id, armazenamento_gb, preco)
    values ((select id from public.lojas), 'apple-iphone-13', 128, 1);
    perform public._ok('BT (atendente) não altera preços', false);
  exception when others then
    perform public._ok('BT (atendente) não altera preços', true);
  end;
end $$;

-- ---------------------------------------------------------------------
-- Admin da loja B
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000b1');

do $$
declare v_b uuid; v_a uuid; v_cfg jsonb; v_preco numeric; v_n int;
begin
  select id into v_b from public.lojas;
  select id into v_a from public.lojas where nome = 'Cobre Mais';
  perform public._ok('BA não enxerga a Cobre Mais', v_a is null);

  insert into public.precos_loja (loja_id, modelo_id, armazenamento_gb, preco)
  values (v_b, 'apple-iphone-13', 128, 1999)
  on conflict (loja_id, modelo_id, armazenamento_gb) do update set preco = excluded.preco;

  select dados into v_cfg from public.configuracao;
  insert into public.avaliacoes (modelo_id, armazenamento_gb, respostas)
  values ('apple-iphone-13', 128, public._respostas(v_cfg))
  returning preco_base into v_preco;
  perform public._ok('avaliação usa o preço próprio da loja B', v_preco = 1999);

  update public.modelos set ativo = false where id = 'apple-iphone-13';
  get diagnostics v_n = row_count;
  perform public._ok('BA não altera modelo do catálogo global', v_n = 0);

  update public.variantes set preco_base = 1 where modelo_id = 'apple-iphone-13';
  get diagnostics v_n = row_count;
  perform public._ok('BA não altera preço de referência global', v_n = 0);

  begin
    insert into public.modelos (id, marca, nome, ano_lancamento, loja_id)
    values ('teste-global-indevido', 'Teste', 'Global', 2025, null);
    perform public._ok('BA não cria modelo global', false);
  exception when others then
    perform public._ok('BA não cria modelo global', true);
  end;

  insert into public.modelos (id, marca, nome, ano_lancamento, loja_id)
  values ('lb-teste-proprio', 'Teste', 'Modelo Próprio B', 2025, v_b);
  insert into public.variantes (modelo_id, armazenamento_gb, preco_base)
  values ('lb-teste-proprio', 64, 500);
  perform public._ok('BA cria modelo próprio da loja', exists (select 1 from public.modelos where id = 'lb-teste-proprio'));

  insert into public.modelos_ocultos (loja_id, modelo_id) values (v_b, 'apple-iphone-12');
  begin
    insert into public.avaliacoes (modelo_id, armazenamento_gb, respostas)
    values ('apple-iphone-12', 128, public._respostas(v_cfg));
    perform public._ok('modelo oculto não pode ser avaliado na loja B', false);
  exception when others then
    perform public._ok('modelo oculto não pode ser avaliado na loja B', true);
  end;

  perform public._ok('BA vê os 2 usuários da própria loja', (select count(*) = 2 from public.perfis));

  begin
    update public.perfis set papel = 'atendente' where id = '00000000-0000-4000-8000-0000000000b1';
    perform public._ok('loja não fica sem administrador', false);
  exception when others then
    perform public._ok('loja não fica sem administrador', true);
  end;

  begin
    update public.avaliacoes set oferta = 99999, loja_id = gen_random_uuid();
    perform public._ok('BA não altera valor nem loja da avaliação', false);
  exception when others then
    perform public._ok('BA não altera valor nem loja da avaliação', true);
  end;
end $$;

-- ---------------------------------------------------------------------
-- Atendente da Cobre Mais
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000a2');

do $$
declare v_cfg jsonb; v_num bigint; v_preco numeric; v_ref numeric;
begin
  perform public._ok('AT não vê modelo próprio da loja B',
    not exists (select 1 from public.modelos where id = 'lb-teste-proprio'));
  perform public._ok('AT não vê avaliações da loja B',
    (select count(*) = 0 from public.avaliacoes where loja_id <> (select id from public.lojas)));
  perform public._ok('AT não vê preços próprios da loja B', (select count(*) = 0 from public.precos_loja));

  select dados into v_cfg from public.configuracao;
  select preco_base into v_ref from public.variantes where modelo_id = 'apple-iphone-12' and armazenamento_gb = 128;
  insert into public.avaliacoes (modelo_id, armazenamento_gb, respostas)
  values ('apple-iphone-12', 128, public._respostas(v_cfg))
  returning numero, preco_base into v_num, v_preco;
  perform public._ok('Cobre Mais continua a própria numeração (nº 4)', v_num = 4, v_num::text);
  perform public._ok('modelo oculto na loja B segue disponível na Cobre Mais', v_preco = v_ref);

  begin
    insert into public.avaliacoes (modelo_id, armazenamento_gb, respostas)
    values ('lb-teste-proprio', 64, public._respostas(v_cfg));
    perform public._ok('AT não avalia modelo próprio da loja B', false);
  exception when others then
    perform public._ok('AT não avalia modelo próprio da loja B', true);
  end;
end $$;

-- ---------------------------------------------------------------------
-- Superadmin: dados mascarados, revelação registrada
-- ---------------------------------------------------------------------
select public._como('00000000-0000-4000-8000-0000000000a1');

do $$
declare v_b uuid; v_av uuid; v_nome text; v_tel text; v_imei text; r record;
begin
  select id into v_b from public.lojas where nome = 'Loja B Teste';
  perform public._ok('SA não lê avaliações da loja B direto na tabela',
    (select count(*) = 0 from public.avaliacoes where loja_id = v_b));
  perform public._ok('SA lê a configuração da loja B', exists (select 1 from public.configuracao where loja_id = v_b));

  select id, cliente_nome, cliente_telefone, imei into v_av, v_nome, v_tel, v_imei
    from public.plataforma_avaliacoes(v_b) where numero = 1;
  perform public._ok('nome mascarado no painel', v_nome = 'M*** S***', v_nome);
  perform public._ok('telefone mascarado no painel', v_tel = '(31) *****-4321', v_tel);
  perform public._ok('IMEI mascarado no painel', v_imei = '***********7518', v_imei);

  begin
    perform public.plataforma_revelar_avaliacao(v_av, '');
    perform public._ok('revelar exige motivo', false);
  exception when others then
    perform public._ok('revelar exige motivo', true);
  end;

  select * into r from public.plataforma_revelar_avaliacao(v_av, 'Suporte: conferência de cadastro');
  perform public._ok('SA revela os dados com motivo', r.cliente_nome = 'Maria Souza');
  perform public._ok('acesso fica registrado',
    (select count(*) = 1 from public.acessos_suporte where loja_id = v_b));

  begin
    insert into public.acessos_suporte (usuario_email, loja_id, motivo) values ('x', v_b, 'forjado');
    perform public._ok('ninguém grava registro de acesso manualmente', false);
  exception when others then
    perform public._ok('ninguém grava registro de acesso manualmente', true);
  end;

  update public.lojas set situacao = 'suspensa' where id = v_b;
  perform public._ok('SA suspende a loja B', (select situacao = 'suspensa' from public.lojas where id = v_b));
end $$;

-- Loja suspensa não registra avaliações; admin B vê o registro de acesso.
select public._como('00000000-0000-4000-8000-0000000000b1');

do $$
declare v_cfg jsonb;
begin
  perform public._ok('admin da loja vê quem acessou os dados dela',
    (select count(*) >= 1 from public.acessos_suporte));
  select dados into v_cfg from public.configuracao;
  begin
    insert into public.avaliacoes (modelo_id, armazenamento_gb, respostas)
    values ('apple-iphone-13', 128, public._respostas(v_cfg));
    perform public._ok('loja suspensa não registra avaliações', false);
  exception when others then
    perform public._ok('loja suspensa não registra avaliações', sqlerrm like '%suspenso%', sqlerrm);
  end;
end $$;

-- Conta master: troca de loja, invisível para a loja, edita configuração.
select public._como('00000000-0000-4000-8000-0000000000a1');

do $$
declare v_b uuid; v_n int;
begin
  select id into v_b from public.lojas where nome = 'Loja B Teste';
  perform public.plataforma_trocar_loja(v_b);
  perform public._ok('master troca para a loja B',
    (select loja_nome = 'Loja B Teste' and papel = 'admin' from public.meu_acesso()));
  perform public._ok('troca fica registrada para a loja',
    (select count(*) = 2 from public.acessos_suporte where loja_id = v_b));
  update public.configuracao set dados = jsonb_set(dados, '{regras,margemLucro}', '42') where loja_id = v_b;
  get diagnostics v_n = row_count;
  perform public._ok('master altera a margem da loja B', v_n = 1);
  perform public._ok('master não entra na contagem de usuários',
    (select usuarios = 2 from public.plataforma_lojas() where id = v_b));
end $$;

select public._como('00000000-0000-4000-8000-0000000000b1');

do $$
declare v_n int;
begin
  perform public._ok('admin da loja não vê a conta master', (select count(*) = 2 from public.perfis));
  update public.perfis set papel = 'atendente' where id = '00000000-0000-4000-8000-0000000000a1';
  get diagnostics v_n = row_count;
  perform public._ok('admin da loja não altera a conta master', v_n = 0);
  perform public._ok('margem alterada pela plataforma vale para a loja',
    (select (dados -> 'regras' ->> 'margemLucro')::int = 42 from public.configuracao));
end $$;

select public._como('00000000-0000-4000-8000-0000000000a1');

do $$
begin
  perform public.plataforma_trocar_loja((select id from public.lojas where nome = 'Cobre Mais'));
  perform public._ok('master volta para a Cobre Mais',
    (select loja_nome = 'Cobre Mais' from public.meu_acesso()));
end $$;

-- Usuário sem loja não enxerga nada da operação.
select public._como('00000000-0000-4000-8000-0000000000c1');

do $$
begin
  perform public._ok('usuário sem loja não vê configurações', (select count(*) = 0 from public.configuracao));
  perform public._ok('usuário sem loja não vê lojas', (select count(*) = 0 from public.lojas));
  perform public._ok('usuário sem loja não vê avaliações', (select count(*) = 0 from public.avaliacoes));
end $$;

reset role;

select n, ok, teste, detalhe from public._testes order by n;
