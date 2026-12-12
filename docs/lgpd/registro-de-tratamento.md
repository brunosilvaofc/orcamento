# Registro das operações de tratamento

Documento operacional inicial para o controlador revisar e completar antes de disponibilizar cadastro público. Agentes de pequeno porte podem manter registro simplificado quando os critérios da ANPD forem atendidos; essa condição precisa ser avaliada pelo responsável, não presumida pelo software.

## Identificação e papéis

- Controlador: preencher nome/razão social, CNPJ/CPF quando aplicável e endereço de contato.
- Canal de privacidade: preencher `NEXT_PUBLIC_PRIVACY_CONTACT_EMAIL`.
- Encarregado: preencher contato se houver nomeação; avaliar a regra aplicável ao porte e atividade.
- Operador do banco e autenticação: projeto Supabase escolhido pelo controlador.
- Hospedagem e entrega do app: provedor realmente usado na implantação (preencher e confirmar contrato).
- E-mail transacional: serviço configurado no projeto Supabase (preencher e confirmar região/suboperadores).
- Outras integrações: manter esta lista atualizada; Analytics da Vercel foi removido do app.

## Atividades e dados

| Atividade | Titulares e dados | Finalidade | Base legal a confirmar pelo controlador | Destinatários/localização | Retenção e descarte |
| --- | --- | --- | --- | --- | --- |
| Cadastro e autenticação | Prestador: nome, e-mail, credencial gerenciada por Supabase Auth, metadados de perfil e sessão | Criar conta, autenticar, recuperar acesso e proteger o serviço | Preencher por finalidade | Supabase Auth; confirmar região e transferências | Conta até exclusão; confirmar prazos de logs e cópias do provedor |
| Perfil da empresa | Prestador: nome da empresa, CPF/CNPJ, logo, tema, chave Pix, nome e cidade de recebimento | Reutilizar identificação e recebimento em novos orçamentos/PDF | Preencher por finalidade | Banco Supabase do projeto; confirmar região | Até usuário apagar os dados ou a conta; backups conforme provedor |
| Orçamentos | Clientes do prestador: nome e telefone obrigatórios; e-mail, endereço e CPF/CNPJ opcionais; serviços, materiais, valores e observações | Preparar, salvar, consultar, exportar e gerar orçamento/PDF | Prestador deve determinar e documentar a base para dados dos seus clientes; controlador do app deve avaliar a sua própria finalidade | Banco Supabase do projeto | Até exclusão pelo usuário ou da conta; confirmar backups |
| Exportação e exclusão | Dados da própria conta e orçamentos vinculados | Atender acesso, portabilidade quando aplicável e eliminação | Preencher por finalidade | Entrega ao próprio titular autenticado | Arquivo fica sob controle do usuário depois do download |
| Segurança e incidentes | Identificadores de conta, eventos técnicos mantidos pelos provedores e fatos do incidente | Proteger o serviço, investigar e cumprir obrigações | Preencher por finalidade | Supabase, hospedagem e canal de e-mail, conforme contratos | Definir com base legal e prazos aplicáveis; registros de incidentes conforme regra vigente |

## Fluxos, salvaguardas e direitos

- A autenticação e os dados persistentes são isolados por conta com políticas RLS. A aplicação verifica a sessão e filtra registros pelo identificador autenticado.
- O usuário pode corrigir nome/e-mail, exportar JSON, excluir orçamentos específicos e apagar a própria conta após confirmar novamente a senha.
- Exclusão de conta aciona remoção em cascata de orçamentos, perfil da empresa e registro de reconhecimento do aviso. Confirmar prazo de backup residual com os provedores.
- O QR Pix é montado no navegador a partir dos dados informados e é estático, sem valor; não há chamada para API externa de QR.
- Os prestadores devem avaliar base legal e transparência para os dados de seus clientes, reduzir campos ao necessário e responder aos titulares que lhes pedirem informações.
- Não há mecanismo de publicidade/analytics incluído. Rever este registro antes de adicionar qualquer integração ou telemetria.

## Campos que o controlador precisa completar

1. Bases legais por operação, finalidade e categoria de titular.
2. Identidade e papel do controlador/operador em cada fluxo.
3. Região real do Supabase, hospedagem, e-mail e qualquer transferência internacional; mecanismo aplicável quando houver.
4. Contratos, suboperadores, medidas de segurança e prazos de retenção de logs/backups de cada fornecedor.
5. Prazo operacional de retenção por categoria, inclusive cópias e solicitações de exclusão.
6. Responsável por pedidos de titulares e incidentes, canal alternativo e substituto.
7. Avaliar se a atividade/escala requer relatório de impacto, encarregado ou controles adicionais.

## Fontes para revisão

- [LGPD, texto consolidado](https://planalto.gov.br/ccivil_03/_ato2015-2018/2018/lei/l13709compilado.htm)
- [ANPD: direitos dos titulares](https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados-1/direito-dos-titulares)
- [ANPD: agentes de tratamento de pequeno porte e registro simplificado](https://www.gov.br/anpd/pt-br/acesso-a-informacao/institucional/atos-normativos/regulamentacoes_anpd/resolucao-cd-anpd-no-2-de-27-de-janeiro-de-2022)
- [ANPD: guia de segurança para agentes de pequeno porte](https://www.gov.br/anpd/pt-br/centrais-de-conteudo/materiais-educativos-e-publicacoes/guia-orientativo-sobre-seguranca-da-informacao-para-agentes-de-tratamento-de-pequeno-porte)
