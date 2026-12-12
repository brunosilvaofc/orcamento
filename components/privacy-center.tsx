"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Download, Eraser, FileText, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AccountMenu } from "@/components/account-menu";
import { createClient } from "@/lib/supabase/client";

export function PrivacyCenter({ userId, email, fullName }: { userId: string; email: string; fullName: string }) {
  const [name, setName] = useState(fullName);
  const [newEmail, setNewEmail] = useState(email);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [saving, setSaving] = useState(false);

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const supabase = createClient();
      const changes: { data: { full_name: string }; email?: string } = { data: { full_name: name.trim() } };
      const emailChanged = newEmail.trim().toLowerCase() !== email.toLowerCase();
      if (emailChanged) changes.email = newEmail.trim();
      const { error } = await supabase.auth.updateUser(changes);
      if (error) throw new Error("Não foi possível atualizar o perfil. Confira o e-mail ou tente novamente.");
      toast.success(emailChanged ? "Confira seu e-mail para confirmar a alteração do endereço." : "Nome atualizado.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível atualizar o perfil.");
    } finally { setSaving(false); }
  }

  async function exportData() {
    setSaving(true);
    try {
      const response = await fetch("/api/privacy/export", { cache: "no-store", headers: { "X-Expected-User-Id": userId } });
      if (response.status === 401) { window.location.replace("/login"); return; }
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Não foi possível exportar seus dados.");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `meus-dados-${new Date().toISOString().slice(0, 10)}.json`;
      link.click();
      URL.revokeObjectURL(url);
      toast.success("Exportação dos seus dados concluída.");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível exportar seus dados.");
    } finally { setSaving(false); }
  }

  async function deleteAccount() {
    if (saving) return;
    if (confirmation !== "EXCLUIR MINHA CONTA" || !password) {
      toast.error("Digite a frase de confirmação e sua senha atual.");
      return;
    }
    setSaving(true);
    try {
      const response = await fetch("/api/privacy/account", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Expected-User-Id": userId },
        body: JSON.stringify({ confirmation, password }),
      });
      if (response.status === 401) {
        const result = await response.json().catch(() => ({}));
        if (result.error?.includes("sessão")) { window.location.replace("/login"); return; }
        throw new Error(result.error || "Não foi possível confirmar a senha.");
      }
      if (!response.ok) {
        const result = await response.json().catch(() => ({}));
        throw new Error(result.error || "Não foi possível excluir a conta.");
      }
      await createClient().auth.signOut({ scope: "local" });
      window.location.replace("/login?success=account-deleted");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Não foi possível excluir a conta.");
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-slate-50">
      <header className="border-b bg-white">
        <div className="mx-auto flex max-w-3xl flex-wrap items-center justify-between gap-3 p-4 sm:p-6">
          <div><h1 className="text-xl font-bold text-slate-900">Privacidade da conta</h1></div>
          <AccountMenu email={email} />
        </div>
      </header>

      <div className="mx-auto max-w-3xl space-y-5 p-4 sm:p-6">
        <Card className="gap-3 p-5"><div className="flex items-center gap-2"><ShieldCheck className="h-5 w-5 text-emerald-700" /><h2 className="font-semibold">Seus dados e seus direitos</h2></div><p className="text-sm leading-6 text-slate-600">Revise seu perfil, baixe uma cópia dos dados vinculados à conta e exclua orçamentos ou a conta. Para detalhes sobre finalidades, fornecedores e direitos, consulte o <Link className="font-medium underline" href="/privacidade">Aviso de Privacidade</Link>.</p></Card>

        <Card className="gap-4 p-5">
          <div><h2 className="font-semibold">Corrigir dados do perfil</h2><p className="mt-1 text-sm text-slate-600">A alteração do e-mail pode exigir confirmação em uma ou mais caixas de entrada.</p></div>
          <form onSubmit={updateProfile} className="space-y-4">
            <div className="space-y-1.5"><Label htmlFor="privacy-name">Nome</Label><Input id="privacy-name" autoComplete="name" maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="privacy-email">E-mail</Label><Input id="privacy-email" type="email" autoComplete="email" maxLength={254} value={newEmail} onChange={(event) => setNewEmail(event.target.value)} /></div>
            <Button disabled={saving || !name.trim() || !newEmail.trim()}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}Salvar perfil</Button>
          </form>
        </Card>

        <Card className="gap-3 p-5"><div className="flex items-center gap-2"><FileText className="h-5 w-5 text-primary" /><h2 className="font-semibold">Acessar e exportar dados</h2></div><p className="text-sm leading-6 text-slate-600">Baixe um arquivo JSON com seus dados de conta, perfil da empresa, registro do aviso de privacidade e orçamentos salvos, incluindo dados de clientes que você inseriu.</p><Button variant="outline" onClick={exportData} disabled={saving}><Download className="h-4 w-4" /> Baixar meus dados</Button></Card>

        <Card className="gap-3 border-red-200 p-5">
          <div className="flex items-center gap-2"><Eraser className="h-5 w-5 text-red-700" /><h2 className="font-semibold text-red-900">Excluir permanentemente minha conta</h2></div>
          <p className="text-sm leading-6 text-slate-700">A exclusão remove os orçamentos, as configurações da empresa e os dados vinculados à conta. Esta ação não pode ser desfeita. Baixe uma cópia antes, se precisar.</p>
          <div className="space-y-1.5"><Label htmlFor="delete-confirmation">Digite EXCLUIR MINHA CONTA</Label><Input id="delete-confirmation" value={confirmation} onChange={(event) => setConfirmation(event.target.value)} autoComplete="off" /></div>
          <div className="space-y-1.5"><Label htmlFor="delete-password">Confirme sua senha atual</Label><Input id="delete-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" maxLength={128} /></div>
          <Button variant="destructive" disabled={saving || confirmation !== "EXCLUIR MINHA CONTA" || !password} onClick={deleteAccount}>{saving && <Loader2 className="h-4 w-4 animate-spin" />}Excluir minha conta</Button>
        </Card>
      </div>
    </main>
  );
}
