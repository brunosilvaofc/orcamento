import { SavedBudget } from "@/components/saved-budget";
import { SessionGuard } from "@/components/session-guard";
import { requireUser } from "@/lib/require-user";
import { notFound } from "next/navigation";

export const dynamic = "force-dynamic";

export default async function BudgetPage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id)) notFound();
  return <SessionGuard key={user.id} userId={user.id}><SavedBudget id={id} userId={user.id} /></SessionGuard>;
}
