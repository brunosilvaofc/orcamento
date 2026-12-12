import { AuthForm } from "@/components/auth/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { safeNextPath } from "@/lib/auth/redirect";

export const metadata = { title: "Entrar | Elétricamento" };
export const dynamic = "force-dynamic";

export default async function LoginPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const params = await searchParams;
  const next = typeof params.next === "string" ? safeNextPath(params.next) : "/";
  const error = params.error === "link" ? "Este link é inválido ou expirou. Entre na sua conta ou solicite um novo link de recuperação." : undefined;
  return <>
    {params.success === "password" && <p role="status" className="bg-emerald-50 p-3 text-center text-sm text-emerald-800">Senha atualizada. Entre com sua nova senha.</p>}
    {params.success === "account-deleted" && <p role="status" className="bg-emerald-50 p-3 text-center text-sm text-emerald-800">A exclusão da conta foi concluída.</p>}
    <AuthForm mode="login" configured={isSupabaseConfigured()} next={next} initialError={error} />
  </>;
}
