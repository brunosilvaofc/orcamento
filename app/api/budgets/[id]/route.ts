import { budgetRecordIdSchema } from "@/lib/budget-schema";
import { getBudget } from "@/lib/budget-repository";
import { apiError, authenticatedClient, json } from "../http";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { client, user } = await authenticatedClient(request);
    const { id } = await context.params;
    if (!budgetRecordIdSchema.safeParse(id).success) return json({ error: "Orçamento não encontrado." }, 404);
    return json(await getBudget(client, user.id, id));
  } catch (error) { return apiError(error); }
}
