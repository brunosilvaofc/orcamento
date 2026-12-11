# Testes de navegador

Execute `npm run test:e2e` depois de instalar Chromium com `npx playwright install chromium`.

O Playwright inicia o aplicativo real em `127.0.0.1:3100` e um serviço HTTP **simulado**, restrito aos testes, em `127.0.0.1:55431`. As credenciais são fictícias. Não existe desvio de autenticação no código de produção: o SDK Supabase, cookies SSR, proxy, APIs, validação, repositório e telas são executados normalmente contra a simulação.

Os testes cobrem bloqueio anônimo e headers, cadastro/login/recuperação, falha de salvamento sem perder dados, histórico depois de recarregar, preservação visual do orçamento e download de PDF antes e depois da recuperação. A comparação de imagens verifica o mesmo orçamento nas duas telas, sem alterar o gerador de PDF.

Estes testes não validam entrega de e-mails nem a infraestrutura hospedada do Supabase. As políticas SQL de isolamento são verificadas separadamente nos testes de banco. A configuração final também precisa ser verificada no projeto Supabase do usuário.

As duas portas precisam estar livres. O servidor de desenvolvimento usa `.next/dev`; não execute outro `next dev` deste projeto ao mesmo tempo.
