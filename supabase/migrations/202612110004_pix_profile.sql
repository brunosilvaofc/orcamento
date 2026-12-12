-- Dados de recebimento Pix ficam na configuração individual do prestador.
begin;

alter table public.user_settings
  add column if not exists pix_key_type text not null default 'cpf',
  add column if not exists pix_key text not null default '',
  add column if not exists pix_merchant_name text not null default '',
  add column if not exists pix_merchant_city text not null default '';

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'user_settings_pix_key_type') then
    alter table public.user_settings add constraint user_settings_pix_key_type
      check (pix_key_type in ('cpf', 'cnpj', 'email', 'phone', 'random'));
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_settings_pix_key_length') then
    alter table public.user_settings add constraint user_settings_pix_key_length check (char_length(pix_key) <= 77);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_settings_pix_name_length') then
    alter table public.user_settings add constraint user_settings_pix_name_length check (char_length(pix_merchant_name) <= 25);
  end if;
  if not exists (select 1 from pg_constraint where conname = 'user_settings_pix_city_length') then
    alter table public.user_settings add constraint user_settings_pix_city_length check (char_length(pix_merchant_city) <= 15);
  end if;
end $$;

grant insert (user_id, company_name, company_doc_type, company_document, logo, theme_color, pix_key_type, pix_key, pix_merchant_name, pix_merchant_city)
  on public.user_settings to authenticated;
grant update (company_name, company_doc_type, company_document, logo, theme_color, pix_key_type, pix_key, pix_merchant_name, pix_merchant_city)
  on public.user_settings to authenticated;

comment on column public.user_settings.pix_key is
  'Chave Pix privada do titular, acessível somente ao próprio usuário pela política RLS.';

commit;
