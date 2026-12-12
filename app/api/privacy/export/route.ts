import { NextResponse } from "next/server";
import { apiError, authenticatedClient } from "@/app/api/budgets/http";
import { BudgetRepositoryError } from "@/lib/budget-repository";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { client, user } = await authenticatedClient(request);
    const [{ data: settings, error: settingsError }, { data: acceptances, error: acceptanceError }] = await Promise.all([
      client.from("user_settings").select("*").eq("user_id", user.id).maybeSingle(),
      client.from("privacy_notice_acceptances").select("notice_version,accepted_at").eq("user_id", user.id).order("accepted_at", { ascending: true }),
    ]);
    if (settingsError || acceptanceError) throw new BudgetRepositoryError(503, "Não foi possível reunir todos os dados da conta para exportação.");

    const budgets: Record<string, unknown>[] = [];
    for (let from = 0; ; from += 500) {
      const { data, error } = await client.from("budgets")
        .select("id,budget,logo,theme_color,created_at")
        .eq("user_id", user.id).order("created_at", { ascending: true }).range(from, from + 499);
      if (error) throw new BudgetRepositoryError(503, "Não foi possível reunir todos os dados da conta para exportação.");
      budgets.push(...(data ?? []));
      if (!data || data.length < 500) break;
    }

    const exportedAt = new Date().toISOString();
    const body = {
      format: "exportacao-dados-pessoais-v1",
      exportedAt,
      account: { id: user.id, email: user.email ?? null, createdAt: user.created_at ?? null, profile: user.user_metadata ?? {} },
      companySettings: settings,
      privacyNoticeAcceptances: acceptances ?? [],
      budgets,
    };
    return NextResponse.json(body, {
      headers: {
        "Cache-Control": "private, no-store, max-age=0",
        "Content-Disposition": `attachment; filename="exportacao-dados-${exportedAt.slice(0, 10)}.json"`,
        Vary: "Cookie",
      },
    });
  } catch (error) { return apiError(error); }
}
