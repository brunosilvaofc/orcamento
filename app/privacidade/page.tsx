import Link from "next/link";
import { getPrivacyNoticeConfig, PRIVACY_NOTICE_VERSION } from "@/lib/privacy";

export const metadata = { title: "Aviso de Privacidade | Elétricamento" };

export default function PrivacyNoticePage() {
  const config = getPrivacyNoticeConfig();
  return (
    <main className="min-h-screen bg-slate-50 px-4 py-10 text-slate-800">
      <article className="mx-auto max-w-3xl space-y-6 rounded-2xl border bg-white p-6 shadow-sm sm:p-10">
        <header className="space-y-2">
          <Link href="/login" className="text-sm underline underline-offset-4">Voltar ao sistema</Link>
          <h1 className="text-3xl font-bold">Aviso de Privacidade</h1>
          <p className="text-sm text-slate-500">Versão {PRIVACY_NOTICE_VERSION} · Atualizado em 11 de dezembro de 2026</p>
        </header>

        {!config.ready && <div role="alert" className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm leading-6 text-amber-950">
          Este aviso está incompleto e precisa ser preenchido pelo responsável pelo serviço antes de abrir o cadastro ao público. Configure controlador, canal, bases legais, destinatários, localização e retenção no arquivo de ambiente do aplicativo.
        </div>}

        <section className="space-y-2"><h2 className="text-xl font-semibold">Quem trata os dados</h2>
          <p>Controlador informado para este serviço: <strong>{config.controllerName || "não configurado"}</strong>.</p>
          <p>Canal para privacidade e direitos do titular: {config.contactEmail ? <a className="underline" href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a> : <strong>não configurado</strong>}.</p>
          {config.dpoContact && <p>Contato do encarregado, se nomeado: {config.dpoContact}.</p>}
          <p>O responsável deve confirmar se atua como controlador, operador ou em outro papel em cada relação de tratamento e manter esta informação atualizada.</p>
        </section>

        <section className="space-y-2"><h2 className="text-xl font-semibold">Dados usados e finalidades</h2>
          <p>Para criar e proteger sua conta, o serviço trata nome, e-mail, credenciais de autenticação e registros técnicos da sessão. Para manter seus orçamentos, você pode salvar identificação e documento da empresa, logotipo, cor, chave Pix e nome/cidade de recebimento. Os orçamentos podem conter nome e telefone do cliente, além de e-mail, endereço, CPF/CNPJ, serviços, materiais, valores e observações que você decidir incluir.</p>
          <p>Esses dados são usados para autenticar a conta, salvar e reabrir orçamentos, gerar PDF/QR Pix, fornecer exportação e atender pedidos de suporte e direitos de privacidade. O QR Pix é gerado no navegador e não chama um serviço externo de geração.</p>
          <p>Bases legais informadas pelo responsável: <strong>{config.legalBases || "não configuradas; o responsável deve avaliar cada finalidade"}</strong>. A caixa no cadastro registra que o aviso foi apresentado; ela não representa, por si só, consentimento para todos os tratamentos.</p>
        </section>

        <section className="space-y-2"><h2 className="text-xl font-semibold">Dados de clientes incluídos nos orçamentos</h2>
          <p>Você decide quais dados dos seus clientes incluir. Informe-os sobre o uso desses dados, colete apenas o necessário e confirme que possui uma base legal adequada para registrar e compartilhar cada informação no orçamento. O responsável por esta aplicação não recebe os dados diretamente dos clientes do prestador.</p>
        </section>

        <section className="space-y-2"><h2 className="text-xl font-semibold">Compartilhamento e localização</h2>
          <p>Os dados podem ser compartilhados com estes operadores informados pelo responsável: <strong>{config.recipients || "não informados"}</strong>. O projeto Supabase pode enviar e-mails de confirmação e recuperação conforme a configuração do responsável. A localização indicada pelo responsável é: <strong>{config.dataLocation || "não informada; confirme a região do banco, da hospedagem e eventuais transferências internacionais antes de publicar"}</strong>.</p>
          <p>O aplicativo não inclui publicidade comportamental. Cookies e armazenamento local são usados para manter a sessão e o funcionamento do serviço.</p>
        </section>

        <section className="space-y-2"><h2 className="text-xl font-semibold">Retenção e segurança</h2>
          <p>Prazo informado pelo responsável: <strong>{config.retention || "não informado; precisa ser definido antes da publicação"}</strong>. Você pode excluir orçamentos individualmente ou excluir a conta; a exclusão remove os registros vinculados em cascata no banco. Cópias de segurança e registros mantidos pelos provedores podem seguir prazos próprios, que o responsável deve verificar e informar aqui.</p>
          <p>O serviço usa autenticação, regras de acesso por titular, validação de dados, transporte HTTPS na implantação e controles para reduzir exposição. Nenhuma medida elimina todo risco. O responsável mantém um plano de resposta e canal para comunicar incidentes quando exigido.</p>
        </section>

        <section className="space-y-2"><h2 className="text-xl font-semibold">Seus direitos e como exercê-los</h2>
          <p>Você pode solicitar confirmação e acesso, correção, portabilidade quando aplicável, informação sobre compartilhamento, oposição ou revisão quando cabíveis e eliminação nos casos previstos em lei. Se alguma atividade usar consentimento como base legal, você pode pedir sua revogação pelo canal de privacidade, observados os efeitos e exceções legais. Confirmação e acesso simplificado podem ser imediatos; pedidos que exigem declaração completa podem ter prazo legal de resposta de até 15 dias.</p>
          <p>Na área <Link className="font-medium underline" href="/conta/privacidade">Privacidade da conta</Link>, você pode exportar os dados, corrigir nome/e-mail, excluir orçamentos e apagar sua conta. Para outros pedidos, use o canal {config.contactEmail ? <a className="underline" href={`mailto:${config.contactEmail}`}>{config.contactEmail}</a> : "de contato que o responsável deve configurar"}. Também é possível apresentar petição à ANPD.</p>
        </section>

        <p className="border-t pt-4 text-xs leading-5 text-slate-500">Este texto é um modelo técnico do aplicativo. O responsável deve revisar finalidade, bases legais, prazos de retenção, fornecedores, transferências internacionais, canal e procedimentos antes de publicá-lo.</p>
      </article>
    </main>
  );
}
