import { BudgetHistory } from "@/components/budget-history";
import { SessionGuard } from "@/components/session-guard";
import { requireUser } from "@/lib/require-user";

export const dynamic = "force-dynamic";

export default async function HistoryPage() {
  const user = await requireUser();
  return <SessionGuard key={user.id} userId={user.id}><BudgetHistory userId={user.id} email={user.email ?? ""} /></SessionGuard>;
}
