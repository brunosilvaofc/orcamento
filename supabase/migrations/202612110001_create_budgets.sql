-- Execute no SQL Editor do Supabase ou com psql conectado ao banco do projeto.
-- Pode ser executado novamente. Não remove orçamentos nem usuários existentes.
begin;

create table if not exists public.budgets (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  budget jsonb not null,
  logo text,
  theme_color text not null,
  created_at timestamptz not null default now(),
  budget_number text generated always as (budget ->> 'id') stored not null,
  client_name text generated always as (budget -> 'client' ->> 'name') stored not null,
  grand_total numeric generated always as ((budget ->> 'grandTotal')::numeric) stored not null,
  constraint budgets_user_number_unique unique (user_id, budget_number),
  constraint budgets_budget_object check (jsonb_typeof(budget) = 'object'),
  constraint budgets_budget_size check (octet_length(budget::text) <= 2097152),
  constraint budgets_number_valid check (budget_number ~ '^[a-zA-Z0-9_-]{1,100}$'),
  constraint budgets_client_valid check (length(trim(client_name)) between 1 and 200),
  constraint budgets_total_valid check (grand_total >= 0 and grand_total <= 1000000000),
  constraint budgets_services_valid check (
    case when jsonb_typeof(budget -> 'services') = 'array'
      then jsonb_array_length(budget -> 'services') between 1 and 200
      else false end
  ),
  constraint budgets_materials_valid check (
    case when jsonb_typeof(budget -> 'materials') = 'array'
      then jsonb_array_length(budget -> 'materials') <= 200
      else false end
  ),
  constraint budgets_logo_valid check (
    logo is null or (
      octet_length(logo) <= 2796234
      and logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$'
    )
  ),
  constraint budgets_theme_valid check (theme_color in (
    'from-blue-700 to-blue-500',
    'from-emerald-700 to-emerald-500',
    'from-red-700 to-red-500',
    'from-orange-600 to-orange-400',
    'from-slate-900 to-slate-700',
    'from-purple-700 to-purple-500',
    'from-primary to-[#FFD54F]'
  ))
);

create index if not exists budgets_user_created_idx
  on public.budgets (user_id, created_at desc, id desc);

alter table public.budgets enable row level security;
alter table public.budgets force row level security;

drop policy if exists "budgets_select_own" on public.budgets;
create policy "budgets_select_own" on public.budgets
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "budgets_insert_own" on public.budgets;
create policy "budgets_insert_own" on public.budgets
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

-- Os snapshots não podem ser alterados. A migração 003 concede ao titular a
-- exclusão do próprio registro para atender a pedidos de eliminação.
revoke all on table public.budgets from public, anon, authenticated;
grant select on table public.budgets to authenticated;
grant insert (user_id, budget, logo, theme_color) on table public.budgets to authenticated;

comment on table public.budgets is
  'Snapshots privados e não editáveis de orçamentos; cada usuário acessa e pode excluir somente seus registros.';

commit;
