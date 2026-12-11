import { budgetSnapshotSchema, historyQuerySchema } from "@/lib/budget-schema";
import { listBudgets, saveBudget } from "@/lib/budget-repository";
import { apiError, assertSameOrigin, authenticatedClient, json, readBoundedJson } from "./http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { client, user } = await authenticatedClient(request);
    const params = new URL(request.url).searchParams;
    const parsed = historyQuerySchema.safeParse({ page: params.get("page") ?? undefined, q: params.get("q") ?? undefined });
    if (!parsed.success) return json({ error: "Os filtros do histórico são inválidos." }, 400);
    return json(await listBudgets(client, user.id, parsed.data.page, parsed.data.q));
  } catch (error) { return apiError(error); }
}

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { client, user } = await authenticatedClient(request, true);
    const parsed = budgetSnapshotSchema.safeParse(await readBoundedJson(request));
    if (!parsed.success) {
      return json({ error: "Confira os dados do orçamento antes de salvar.", details: parsed.error.issues.map(({ path, message }) => ({ field: path.join("."), message })) }, 400);
    }
    return json(await saveBudget(client, user.id, parsed.data), 201);
  } catch (error) { return apiError(error); }
}
