import { BudgetBuilder } from "@/components/budget-builder";
import { SessionGuard } from "@/components/session-guard";
import { requireUser } from "@/lib/require-user";

export const dynamic = "force-dynamic";

export default async function Home() {
  const user = await requireUser();
  return (
    <SessionGuard key={user.id} userId={user.id}>
      <BudgetBuilder userId={user.id} email={user.email ?? ""} />
    </SessionGuard>
  );
}
