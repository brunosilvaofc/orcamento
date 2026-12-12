# Configurar o Supabase

O aplicativo salva as informações da empresa e os orçamentos por usuário. Crie seu projeto Supabase e aplique as migrações.

## Criar as tabelas

No terminal, na pasta do projeto, aplique as migrações com os comandos abaixo. Elas criam o histórico, preferências da empresa/Pix e controles de exportação/exclusão com RLS.

Pelo terminal, na pasta do projeto, use:

```sh
npx supabase init
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push --remote
```

O `db push` aplica em ordem todas as migrações de `supabase/migrations/`. Alternativamente, no SQL Editor do Supabase, execute o conteúdo do arquivo consolidado `outputs/criar-tabela-orcamentos.sql`. Os scripts são idempotentes e não removem dados existentes.

## Conectar o aplicativo

Em **Project Settings → API**, copie o **Project URL** e a **Publishable key** (`sb_publishable_...`). Na raiz do projeto, crie seu arquivo local de configuração:

```sh
cp .env.example .env.local
```

Edite `.env.local` e substitua os valores de exemplo. Durante o desenvolvimento, mantenha `NEXT_PUBLIC_SITE_URL=http://localhost:3000`. Preencha também os dados reais do controlador no bloco de privacidade. O cadastro fica desabilitado até haver nome, contato, bases legais avaliadas, destinatários, localização e retenção. Nunca coloque uma chave `service_role` ou `sb_secret_...` no aplicativo.

## Ativar login e cadastro

Em **Authentication → Providers → Email**, habilite o login por e-mail e a confirmação do endereço. Configure a senha mínima com 12 caracteres. Em **Authentication → URL Configuration**, defina o Site URL como `http://localhost:3000` e adicione `http://localhost:3000/auth/callback` às URLs de redirecionamento permitidas. Revise também logs, região, retenção de backups, SMTP e opções de MFA no painel.

Depois de publicar o aplicativo, use seu domínio HTTPS no Site URL, em `NEXT_PUBLIC_SITE_URL` e na URL permitida de callback.

## Executar

```sh
npm install
npm run dev
```

Abra `http://localhost:3000/cadastro`, crie uma conta e confirme o e-mail. Nome/documento da empresa, logo, cor e cadastro Pix ficam salvos na conta e reaparecem nos próximos orçamentos. O QR Pix estático é gerado localmente, sem valor definido; confirme a chave e o recebedor antes de utilizar.

A confirmação e a recuperação de senha dependem da entrega de e-mails configurada no seu projeto Supabase. Orçamentos antigos que só existiam na memória do navegador não são importados para a tabela.

## Privacidade e LGPD

O app fornece aviso de privacidade, registro da versão apresentada no cadastro, exportação em JSON, correção do perfil, exclusão de orçamento e exclusão autenticada da conta. Os documentos em `docs/lgpd/` registram o fluxo inicial, o plano de incidentes e os pontos operacionais que o controlador precisa validar.

Esses controles técnicos não substituem a definição de bases legais, papéis, contratos, prazos de retenção, fornecedores e transferências internacionais do serviço real. Complete `outputs/adequacao-lgpd.md` e preencha as variáveis `NEXT_PUBLIC_PRIVACY_*` com os valores revisados antes de publicar.
