"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, Loader2, LockKeyhole, MailCheck, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createClient } from "@/lib/supabase/client";
import { emailSchema, resetPasswordSchema, signupSchema } from "@/lib/auth/validation";
import { safeNextPath } from "@/lib/auth/redirect";
import { SignOutButton } from "@/components/auth/sign-out-button";
import { PRIVACY_NOTICE_VERSION } from "@/lib/privacy";

export type AuthMode = "login" | "signup" | "forgot" | "reset";

const content = {
  login: { title: "Bem-vindo de volta", description: "Entre para criar orçamentos e consultar seu histórico.", submit: "Entrar" },
  signup: { title: "Crie sua conta", description: "Organize seus orçamentos em um só lugar.", submit: "Criar conta" },
  forgot: { title: "Recupere seu acesso", description: "Enviaremos um link para você escolher uma nova senha.", submit: "Enviar link de recuperação" },
  reset: { title: "Escolha uma nova senha", description: "Use uma senha longa e diferente das suas outras contas.", submit: "Salvar nova senha" },
};

export function AuthForm({ mode, configured, next = "/", initialError, privacyNoticeReady = true }: {
  mode: AuthMode;
  configured: boolean;
  next?: string;
  initialError?: string;
  privacyNoticeReady?: boolean;
}) {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [error, setError] = useState(initialError ?? "");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const [privacyAcknowledged, setPrivacyAcknowledged] = useState(false);
  const copy = content[mode];

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || !configured) return;
    setError("");
    setMessage("");

    if (mode === "signup") {
      const result = signupSchema.safeParse({ name, email, password, confirmation, privacyAcknowledged });
      if (!result.success) { setError(result.error.issues[0].message); return; }
      if (!privacyNoticeReady) { setError("O aviso de privacidade ainda não foi configurado pelo responsável pelo serviço."); return; }
    } else if (mode === "reset") {
      const result = resetPasswordSchema.safeParse({ password, confirmation });
      if (!result.success) { setError(result.error.issues[0].message); return; }
    } else {
      const result = emailSchema.safeParse(email);
      if (!result.success) { setError(result.error.issues[0].message); return; }
      if (mode === "login" && (!password || password.length > 128)) {
        setError("Informe seu e-mail e sua senha.");
        return;
      }
    }

    setBusy(true);
    try {
      const supabase = createClient();
      const siteOrigin = new URL(process.env.NEXT_PUBLIC_SITE_URL || window.location.origin).origin;
      if (mode === "login") {
        const { error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (authError) {
          setError("Não foi possível entrar. Confira e-mail e senha, confirme seu e-mail ou tente novamente mais tarde.");
          return;
        }
        window.location.replace(safeNextPath(next));
        return;
      }
      if (mode === "signup") {
        const { data, error: authError } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: { data: { full_name: name.trim(), privacy_notice_accepted: "true", privacy_notice_version: PRIVACY_NOTICE_VERSION }, emailRedirectTo: `${siteOrigin}/auth/callback` },
        });
        if (authError) {
          setError("Não foi possível concluir o cadastro. Confira os dados ou tente novamente mais tarde.");
          return;
        }
        if (data.session) { window.location.replace("/"); return; }
        setMessage("Se o cadastro puder ser concluído, você receberá um e-mail de confirmação. Confira também a caixa de spam. Se já tem conta, entre ou recupere sua senha.");
        setDone(true);
      }
      if (mode === "forgot") {
        const { error: authError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${siteOrigin}/auth/callback?next=/redefinir-senha`,
        });
        if (authError) {
          setError("Não foi possível enviar o link agora. Tente novamente mais tarde.");
          return;
        }
        setMessage("Se houver uma conta com esse e-mail, você receberá um link de recuperação. Confira também a caixa de spam.");
        setDone(true);
      }
      if (mode === "reset") {
        const { data: { user }, error: userError } = await supabase.auth.getUser();
        if (userError || !user) {
          setError("Este link expirou. Solicite um novo link de recuperação.");
          return;
        }
        const { error: authError } = await supabase.auth.updateUser({ password });
        if (authError) {
          setError("Não foi possível atualizar a senha. Escolha uma senha diferente ou solicite um novo link.");
          return;
        }
        const { error: signOutError } = await supabase.auth.signOut({ scope: "global" });
        if (signOutError) {
          setPassword("");
          setConfirmation("");
          setMessage("Sua senha foi atualizada.");
          setError("Não foi possível encerrar todas as sessões. Use Sair para encerrar o acesso neste dispositivo e tente novamente mais tarde nos demais dispositivos.");
          setDone(true);
          return;
        }
        window.location.replace("/login?success=password");
        return;
      }
      setPassword("");
      setConfirmation("");
    } catch {
      setError("Não foi possível conectar. Verifique sua conexão e tente novamente.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-md">
        <div className="mb-7 flex items-center justify-center gap-3 text-slate-900">
          <div className="rounded-2xl bg-primary p-3"><Zap className="h-7 w-7" aria-hidden="true" /></div>
          <span className="text-xl font-bold tracking-tight">Elétricamento</span>
        </div>
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8" aria-labelledby="auth-title">
          <h1 id="auth-title" className="text-2xl font-bold text-slate-900">{copy.title}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">{copy.description}</p>

          {!configured ? (
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-slate-700" role="status">
              <p className="font-semibold text-slate-900">Acesso em preparação</p>
              <p className="mt-1">O sistema ainda precisa ser conectado ao serviço de autenticação. Assim que a configuração for concluída, você poderá criar sua conta e entrar.</p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-6 space-y-4" aria-busy={busy}>
              {error && <p id="auth-error" role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}
              {message && <div role="status" className="rounded-lg bg-emerald-50 p-3 text-sm leading-6 text-emerald-800"><MailCheck className="mb-2 h-5 w-5" aria-hidden="true" />{message}</div>}
              {done && mode === "reset" && <SignOutButton />}
              {!done && <>
                {mode === "signup" && <div className="space-y-2">
                  <Label htmlFor="auth-name">Nome completo</Label>
                  <Input id="auth-name" name="name" autoComplete="name" required minLength={2} maxLength={120} value={name} onChange={(event) => setName(event.target.value)} disabled={busy} className="h-11 border-slate-300" />
                </div>}
                {mode !== "reset" && <div className="space-y-2">
                  <Label htmlFor="auth-email">E-mail</Label>
                  <Input id="auth-email" name="email" type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} required maxLength={254} placeholder="voce@exemplo.com" value={email} onChange={(event) => setEmail(event.target.value)} disabled={busy} className="h-11 border-slate-300" />
                </div>}
                {mode !== "forgot" && <div className="space-y-2">
                  <Label htmlFor="auth-password">{mode === "reset" ? "Nova senha" : "Senha"}</Label>
                  <Input id="auth-password" name="password" type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "login" ? 1 : 12} maxLength={128} value={password} onChange={(event) => setPassword(event.target.value)} disabled={busy} aria-describedby={mode !== "login" ? "password-help" : undefined} className="h-11 border-slate-300" />
                  {mode !== "login" && <p id="password-help" className="text-xs text-slate-500">Pelo menos 12 caracteres. Uma frase longa é uma boa opção.</p>}
                </div>}
                {mode === "signup" && <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3">
                  {!privacyNoticeReady && <p role="alert" className="text-xs leading-5 text-amber-800">O responsável precisa preencher os dados de contato no aviso antes de habilitar novos cadastros.</p>}
                  <label htmlFor="privacy-acknowledged" className="flex cursor-pointer items-start gap-2 text-sm leading-5 text-slate-700">
                    <input id="privacy-acknowledged" type="checkbox" checked={privacyAcknowledged} onChange={(event) => setPrivacyAcknowledged(event.target.checked)} disabled={busy || !privacyNoticeReady} className="mt-1 h-4 w-4 accent-amber-500" />
                    <span>Li e estou ciente do <Link href="/privacidade" target="_blank" className="font-semibold underline underline-offset-2">Aviso de Privacidade</Link>.</span>
                  </label>
                </div>}
                {(mode === "signup" || mode === "reset") && <div className="space-y-2">
                  <Label htmlFor="auth-confirmation">Confirme a senha</Label>
                  <Input id="auth-confirmation" name="confirmation" type="password" autoComplete="new-password" required minLength={12} maxLength={128} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} disabled={busy} className="h-11 border-slate-300" />
                </div>}
                {mode === "login" && <div className="text-right"><Link href="/recuperar-senha" className="text-sm font-medium text-slate-600 underline underline-offset-4 hover:text-slate-900">Esqueci minha senha</Link></div>}
                <Button type="submit" disabled={busy || (mode === "signup" && !privacyNoticeReady)} className="h-11 w-full font-semibold text-slate-900">{busy && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}{busy ? "Aguarde..." : copy.submit}</Button>
              </>}
            </form>
          )}

          <div className="mt-6 border-t border-slate-100 pt-5 text-center text-sm text-slate-600">
            {mode === "login" ? <>Ainda não tem conta? <Link href="/cadastro" className="font-semibold text-slate-900 underline underline-offset-4">Cadastre-se</Link></> : <Link href="/login" className="inline-flex items-center gap-2 font-medium text-slate-700 hover:text-slate-900"><ArrowLeft className="h-4 w-4" aria-hidden="true" />Voltar para entrar</Link>}
          </div>
          {mode === "reset" && <p className="mt-4 text-center text-sm"><Link href="/recuperar-senha" className="text-slate-600 underline underline-offset-4">Solicitar outro link de recuperação</Link></p>}
        </section>
        <p className="mt-5 flex items-center justify-center gap-2 text-xs text-slate-500"><LockKeyhole className="h-3.5 w-3.5" aria-hidden="true" />Seus orçamentos ficam vinculados à sua conta.</p>
        <p className="mt-3 text-center text-xs text-slate-500"><Link href="/privacidade" className="underline underline-offset-4">Aviso de Privacidade</Link></p>
      </div>
    </main>
  );
}
