import { apiError, assertSameOrigin, authenticatedClient, json, readBoundedJson } from "@/app/api/budgets/http";
import { MAX_BUDGET_BODY_BYTES } from "@/lib/budget-schema";
import { userSettingsPatchSchema } from "@/lib/user-settings-schema";
import { getUserSettings, updateUserSettings } from "@/lib/user-settings-repository";
import { BudgetRepositoryError } from "@/lib/budget-repository";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { client, user } = await authenticatedClient(request);
    return json(await getUserSettings(client, user.id));
  } catch (error) {
    if (error instanceof BudgetRepositoryError) return apiError(error);
    return apiError(new BudgetRepositoryError(503, "Não foi possível carregar os dados salvos da empresa."));
  }
}

export async function PATCH(request: Request) {
  try {
    assertSameOrigin(request);
    const { client, user } = await authenticatedClient(request, true);
    const parsed = userSettingsPatchSchema.safeParse(await readBoundedJson(request, MAX_BUDGET_BODY_BYTES));
    if (!parsed.success) {
      return json({ error: "Confira os dados da empresa e tente novamente." }, 400);
    }
    return json(await updateUserSettings(client, user.id, parsed.data));
  } catch (error) {
    if (error instanceof BudgetRepositoryError) return apiError(error);
    return apiError(new BudgetRepositoryError(503, "Não foi possível salvar os dados da empresa. Tente novamente."));
  }
}
