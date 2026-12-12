import type { SupabaseClient } from "@supabase/supabase-js";
import { BUDGET_PAGE_SIZE, budgetSnapshotSchema, safeHistorySearch, type BudgetSnapshot } from "./budget-schema";

export class BudgetRepositoryError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
  }
}

export interface BudgetSummary {
  id: string;
  budget_number: string;
  client_name: string;
  grand_total: number;
  created_at: string;
}

export async function saveBudget(client: SupabaseClient, userId: string, snapshot: BudgetSnapshot) {
  const { data, error } = await client.from("budgets").insert({
    user_id: userId,
    budget: snapshot.budget,
    logo: snapshot.logo,
    theme_color: snapshot.themeColor,
  }).select("id").single();

  if (!error && data) return { id: data.id as string };

  // A connection may fail after a successful insert. A retry returns that same
  // record only when the entire snapshot matches; it never overwrites history.
  if (error?.code === "23505") {
    const { data: existing, error: readError } = await client.from("budgets")
      .select("id,budget,logo,theme_color")
      .eq("user_id", userId).eq("budget_number", snapshot.budget.id).maybeSingle();
    if (!readError && existing) {
      const parsed = budgetSnapshotSchema.safeParse({ budget: existing.budget, logo: existing.logo, themeColor: existing.theme_color });
      if (parsed.success && JSON.stringify(parsed.data) === JSON.stringify(snapshot)) {
        return { id: existing.id as string };
      }
      throw new BudgetRepositoryError(409, "Este número de orçamento já existe com outros dados. Gere um novo orçamento.");
    }
  }
  throw new BudgetRepositoryError(503, "Não foi possível salvar o orçamento. Tente novamente.");
}

export async function listBudgets(client: SupabaseClient, userId: string, page: number, search: string) {
  const from = (page - 1) * BUDGET_PAGE_SIZE;
  let query = client.from("budgets")
    .select("id,budget_number,client_name,grand_total,created_at", { count: "exact" })
    .eq("user_id", userId)
    .order("created_at", { ascending: false }).order("id", { ascending: false })
    .range(from, from + BUDGET_PAGE_SIZE - 1);
  const safeSearch = safeHistorySearch(search);
  if (safeSearch) query = query.or(`client_name.ilike.%${safeSearch}%,budget_number.ilike.%${safeSearch}%`);
  const { data, error, count } = await query;
  if (error) throw new BudgetRepositoryError(503, "Não foi possível carregar o histórico. Tente novamente.");
  return { budgets: (data ?? []) as BudgetSummary[], total: count ?? 0, page, pageSize: BUDGET_PAGE_SIZE };
}

export async function getBudget(client: SupabaseClient, userId: string, id: string) {
  const { data, error } = await client.from("budgets").select("id,budget,logo,theme_color")
    .eq("user_id", userId).eq("id", id).maybeSingle();
  if (error) throw new BudgetRepositoryError(503, "Não foi possível carregar o orçamento. Tente novamente.");
  if (!data) throw new BudgetRepositoryError(404, "Orçamento não encontrado.");
  const snapshot = budgetSnapshotSchema.safeParse({ budget: data.budget, logo: data.logo, themeColor: data.theme_color });
  if (!snapshot.success) throw new BudgetRepositoryError(422, "Este orçamento contém dados inválidos e não pode ser aberto.");
  return { id: data.id as string, ...snapshot.data };
}

export async function deleteBudget(client: SupabaseClient, userId: string, id: string) {
  const { data, error } = await client.from("budgets").delete()
    .eq("user_id", userId).eq("id", id).select("id").maybeSingle();
  if (error) throw new BudgetRepositoryError(503, "Não foi possível excluir o orçamento. Tente novamente.");
  if (!data) throw new BudgetRepositoryError(404, "Orçamento não encontrado.");
}
