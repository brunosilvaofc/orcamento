# Configurar o Supabase

O aplicativo salva as informações da empresa e os orçamentos por usuário. Crie seu projeto Supabase e aplique as migrações.

## Criar as tabelas

No Supabase, abra **SQL Editor → New query**. Para criar as duas tabelas, cole e execute o conteúdo de `supabase/migrations/202612110001_create_budgets.sql` e depois de `supabase/migrations/202612110002_create_user_settings.sql`. O SQL consolidado entregue junto com o projeto também contém as duas migrações em sequência. As regras RLS limitam cada usuário aos próprios dados; os scripts podem ser executados novamente sem apagar registros existentes.

Pelo terminal, na pasta do projeto, use:

```sh
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push
```

Esse comando aplica as duas migrações de `supabase/migrations/`.

## Conectar o aplicativo

Em **Project Settings → API**, copie o **Project URL** e a **Publishable key** (`sb_publishable_...`). Na raiz do projeto, crie seu arquivo local de configuração:

```sh
cp .env.example .env.local
```

Edite `.env.local` e substitua os valores de exemplo. Durante o desenvolvimento, mantenha `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. Nunca coloque uma chave `service_role` ou `sb_secret_...` no aplicativo.

## Ativar login e cadastro

Em **Authentication → Providers → Email**, habilite o login por e-mail e a confirmação do endereço. Configure a senha mínima com 12 caracteres. Em **Authentication → URL Configuration**, defina o Site URL como `http://localhost:3000` e adicione `http://localhost:3000/auth/callback` às URLs de redirecionamento permitidas.

Depois de publicar o aplicativo, use seu domínio HTTPS no Site URL, em `NEXT_PUBLIC_SITE_URL` e na URL permitida de callback.

## Executar

```sh
npm install
npm run dev
```

Abra `http://localhost:3000/cadastro`, crie uma conta e confirme o e-mail. Nome/documento da empresa, logo e cor escolhida serão salvos automaticamente na conta e reaparecerão ao criar novos orçamentos.

A confirmação e a recuperação de senha dependem da entrega de e-mails configurada no seu projeto Supabase. Orçamentos antigos que só existiam na memória do navegador não são importados para a tabela.
