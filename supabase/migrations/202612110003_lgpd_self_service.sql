-- Direitos de titular: exportação via API com RLS, remoção de orçamento e conta.
-- O aviso aceito no cadastro fica registrado sem permitir alteração pela aplicação.
begin;

drop policy if exists "budgets_delete_own" on public.budgets;
create policy "budgets_delete_own" on public.budgets
  for delete to authenticated
  using ((select auth.uid()) = user_id);
grant delete on table public.budgets to authenticated;

create table if not exists public.privacy_notice_acceptances (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  notice_version text not null,
  accepted_at timestamptz not null default now(),
  constraint privacy_notice_version_length check (char_length(notice_version) between 1 and 40),
  constraint privacy_notice_user_version_unique unique (user_id, notice_version)
);

alter table public.privacy_notice_acceptances enable row level security;
alter table public.privacy_notice_acceptances force row level security;
drop policy if exists "privacy_notice_acceptances_select_own" on public.privacy_notice_acceptances;
create policy "privacy_notice_acceptances_select_own" on public.privacy_notice_acceptances
  for select to authenticated
  using ((select auth.uid()) = user_id);
revoke all on table public.privacy_notice_acceptances from public, anon, authenticated;
grant select on table public.privacy_notice_acceptances to authenticated;

create or replace function public.record_privacy_notice_acceptance()
returns trigger
language plpgsql
security definer
set search_path = pg_catalog, public
as $$
begin
  if new.raw_user_meta_data ->> 'privacy_notice_accepted' = 'true'
    and new.raw_user_meta_data ->> 'privacy_notice_version' = '2026-12-11' then
    insert into public.privacy_notice_acceptances (user_id, notice_version)
    values (new.id, '2026-12-11')
    on conflict (user_id, notice_version) do nothing;
  end if;
  return new;
end;
$$;

revoke all on function public.record_privacy_notice_acceptance() from public, anon, authenticated;
drop trigger if exists record_privacy_notice_acceptance on auth.users;
create trigger record_privacy_notice_acceptance
  after insert on auth.users
  for each row execute function public.record_privacy_notice_acceptance();

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = pg_catalog, auth
as $$
declare
  current_user_id uuid := auth.uid();
begin
  if current_user_id is null then
    raise exception 'Authentication required';
  end if;
  delete from auth.users where id = current_user_id;
  if not found then
    raise exception 'Account not found';
  end if;
end;
$$;

revoke all on function public.delete_own_account() from public, anon, authenticated;
grant execute on function public.delete_own_account() to authenticated;

comment on table public.privacy_notice_acceptances is
  'Registro imutável da versão do aviso reconhecida no cadastro; removido junto com a conta.';
comment on function public.delete_own_account() is
  'Exclui somente a conta autenticada e aciona a remoção em cascata dos dados vinculados.';

commit;
