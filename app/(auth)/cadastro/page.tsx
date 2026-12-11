import { AuthForm } from "@/components/auth/auth-form";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export const metadata = { title: "Criar conta | Elétricamento" };
export const dynamic = "force-dynamic";

export default function SignupPage() {
  return <AuthForm mode="signup" configured={isSupabaseConfigured()} />;
}
