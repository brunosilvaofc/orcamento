-- Verificação opcional: execute como postgres no SQL Editor ou via psql.
-- Requer a migração aplicada. Todos os dados de teste são desfeitos no ROLLBACK.
-- Qualquer violação gera um erro; em caso de erro, execute ROLLBACK antes de continuar.
begin;

insert into auth.users (id, email) values
  ('74bd42f6-7bd1-477f-a9d6-a21000000001', 'rls-a@example.invalid'),
  ('74bd42f6-7bd1-477f-a9d6-a21000000002', 'rls-b@example.invalid');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"74bd42f6-7bd1-477f-a9d6-a21000000001","role":"authenticated"}', true);

insert into public.budgets (user_id, budget, theme_color) values (
  '74bd42f6-7bd1-477f-a9d6-a21000000001',
  '{"id":"RLS-A","client":{"name":"Cliente A"},"grandTotal":10,"services":[{"total":10}],"materials":[]}',
  'from-blue-700 to-blue-500'
);

do $$
begin
  if (select count(*) from public.budgets where budget_number = 'RLS-A') <> 1 then
    raise exception 'FALHA: o proprietário não consegue ler seu orçamento';
  end if;
  begin
    insert into public.budgets (user_id, budget, theme_color) values (
      '74bd42f6-7bd1-477f-a9d6-a21000000002',
      '{"id":"RLS-FORGED","client":{"name":"Cliente B"},"grandTotal":10,"services":[{"total":10}],"materials":[]}',
      'from-blue-700 to-blue-500'
    );
    raise exception 'FALHA: foi possível inserir um orçamento para outro usuário';
  exception when insufficient_privilege then null;
  end;
  begin
    update public.budgets set logo = null where budget_number = 'RLS-A';
    raise exception 'FALHA: foi possível alterar o histórico';
  exception when insufficient_privilege then null;
  end;
  begin
    delete from public.budgets where budget_number = 'RLS-A';
    raise exception 'FALHA: foi possível excluir o histórico';
  exception when insufficient_privilege then null;
  end;
end
$$;

select set_config('request.jwt.claims', '{"sub":"74bd42f6-7bd1-477f-a9d6-a21000000002","role":"authenticated"}', true);
do $$
begin
  if exists (select 1 from public.budgets where budget_number = 'RLS-A') then
    raise exception 'FALHA: outro usuário conseguiu ler o orçamento';
  end if;
end
$$;

set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);
do $$
begin
  begin
    perform 1 from public.budgets;
    raise exception 'FALHA: acesso anônimo permitido';
  exception when insufficient_privilege then null;
  end;
end
$$;

reset role;
rollback;
select 'OK: proprietário isolado, acesso anônimo bloqueado e histórico imutável.' as resultado;
