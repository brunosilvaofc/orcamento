# Checklist antes de publicar

O software inclui mecanismos de privacidade e segurança, mas a configuração, a base legal, a política e os contratos dependem do responsável pela operação. Complete e revise estes itens antes de abrir o cadastro:

- [ ] Criar o projeto Supabase, escolher e registrar a região real do banco.
- [ ] Preencher no ambiente de produção o nome do controlador, canal de privacidade, bases legais por finalidade, destinatários/suboperadores, localização/transferências e retenção. O cadastro fica desabilitado até esses campos estarem preenchidos.
- [ ] Rever cada frase de `/privacidade` com dados reais: hospedagem, e-mail transacional, suporte, contratos, backups, prazos e transferências internacionais.
- [ ] Avaliar o papel de controlador/operador, encarregado, registro de operações, relatório de impacto e medidas adicionais exigíveis no caso concreto.
- [ ] Configurar política de senha, confirmação de e-mail, SMTP, URLs de produção HTTPS, recuperação e alertas administrativos no Supabase.
- [ ] Aplicar todas as migrações com `npx supabase db push`; confirmar RLS habilitado e nenhum acesso anônimo a dados.
- [ ] Configurar contas administrativas individuais, MFA para painel/provedores, menor privilégio, atualização de dependências e cópias de segurança protegidas.
- [ ] Definir quem responde a pedidos de titulares, como confirma identidade sem coletar dados excessivos, como trata solicitações de terceiros e como registra prazos/respostas.
- [ ] Definir eliminação/anonimização nos backups e prazos próprios de logs dos fornecedores; a exclusão da conta não apaga imediatamente backups históricos do provedor.
- [ ] Preparar contato de incidente, substitutos, modelo de comunicação, registro restrito e simulação do fluxo regulatório.
- [ ] Instruir prestadores para informar seus clientes, usar apenas dados necessários e manter base legal própria para inserir esses dados nos orçamentos.
- [ ] Confirmar a chave Pix, nome e cidade do recebedor; fazer leitura e pagamento de teste de baixo valor antes de usar o QR em um orçamento real.
- [ ] Revisar e republicar o aviso sempre que mudar finalidade, fornecedor, retenção ou fluxo relevante; a versão aceita no cadastro fica registrada.

## Comandos do Supabase

Na pasta do projeto, o caminho pelo terminal é:

```sh
npx supabase init
npx supabase login
npx supabase link --project-ref SEU_PROJECT_REF
npx supabase db push --remote
```

O `db push` aplica em ordem os arquivos de `supabase/migrations/`. Para SQL Editor, use o arquivo consolidado `criar-tabela-orcamentos.sql` entregue na pasta `outputs`.
