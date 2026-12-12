import { PrivacyCenter } from "@/components/privacy-center";
import { SessionGuard } from "@/components/session-guard";
import { requireUser } from "@/lib/require-user";

export const dynamic = "force-dynamic";
export const metadata = { title: "Privacidade da conta | Elétricamento" };

export default async function PrivacyCenterPage() {
  const user = await requireUser();
  return <SessionGuard key={user.id} userId={user.id}><PrivacyCenter userId={user.id} email={user.email ?? ""} fullName={typeof user.user_metadata.full_name === "string" ? user.user_metadata.full_name : ""} /></SessionGuard>;
}
