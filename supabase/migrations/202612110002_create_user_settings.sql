-- Preferências da empresa, logo e aparência salvas na conta do usuário.
-- Pode ser executada novamente sem sobrescrever configurações existentes.
begin;

create table if not exists public.user_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  company_name text not null default '',
  company_doc_type text not null default 'cnpj',
  company_document text not null default '',
  logo text,
  theme_color text not null default 'from-blue-700 to-blue-500',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint user_settings_name_length check (char_length(company_name) <= 200),
  constraint user_settings_doc_type check (company_doc_type in ('cpf', 'cnpj')),
  constraint user_settings_document_length check (char_length(company_document) <= 30),
  constraint user_settings_logo_valid check (
    logo is null or (
      octet_length(logo) <= 2796234
      and logo ~ '^data:image/(png|jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$'
    )
  ),
  constraint user_settings_theme_valid check (theme_color in (
    'from-blue-700 to-blue-500',
    'from-emerald-700 to-emerald-500',
    'from-red-700 to-red-500',
    'from-orange-600 to-orange-400',
    'from-slate-900 to-slate-700',
    'from-purple-700 to-purple-500',
    'from-primary to-[#FFD54F]'
  ))
);

create or replace function public.set_user_settings_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists user_settings_updated_at on public.user_settings;
create trigger user_settings_updated_at
  before update on public.user_settings
  for each row execute function public.set_user_settings_updated_at();

alter table public.user_settings enable row level security;
alter table public.user_settings force row level security;

drop policy if exists "user_settings_select_own" on public.user_settings;
create policy "user_settings_select_own" on public.user_settings
  for select to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_settings_insert_own" on public.user_settings;
create policy "user_settings_insert_own" on public.user_settings
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "user_settings_update_own" on public.user_settings;
create policy "user_settings_update_own" on public.user_settings
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

revoke all on table public.user_settings from public, anon, authenticated;
grant select on table public.user_settings to authenticated;
grant insert (user_id, company_name, company_doc_type, company_document, logo, theme_color)
  on table public.user_settings to authenticated;
grant update (company_name, company_doc_type, company_document, logo, theme_color)
  on table public.user_settings to authenticated;

revoke all on function public.set_user_settings_updated_at() from public, anon, authenticated;

comment on table public.user_settings is
  'Dados da empresa, logotipo e aparência salvos por conta para novos orçamentos.';

commit;
