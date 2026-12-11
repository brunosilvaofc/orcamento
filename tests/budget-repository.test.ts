import assert from "node:assert/strict";
import test from "node:test";
import type { SupabaseClient } from "@supabase/supabase-js";
import { budgetSnapshotSchema } from "../lib/budget-schema";
import { getBudget, listBudgets, saveBudget } from "../lib/budget-repository";

const snapshot = budgetSnapshotSchema.parse({
  budget: {
    id: "202612-retry", date: "2026-12-11T12:00:00.000Z",
    client: { name: "Ana", phone: "11999999999" },
    services: [{ id: "service", name: "Instalação", unitPrice: 10, quantity: 1, total: 10 }],
    materials: [], servicesTotal: 10, materialsTotal: 0, grandTotal: 10,
    warranty: "90 dias", validity: "7 dias", paymentMethods: "PIX",
  },
  logo: null,
  themeColor: "from-blue-700 to-blue-500",
});

function fakeClient(responses: unknown[]) {
  const calls: Array<{ method: string; args: unknown[] }> = [];
  let index = 0;
  const client = {
    from(table: string) {
      calls.push({ method: "from", args: [table] });
      const result = responses[index++];
      const chain: Record<string, unknown> = {
        then(resolve: (result: unknown) => void) { resolve(result); },
      };
      for (const method of ["select", "insert", "eq", "order", "range", "or", "single", "maybeSingle"]) {
        chain[method] = (...args: unknown[]) => { calls.push({ method, args }); return chain; };
      }
      return chain;
    },
  } as unknown as SupabaseClient;
  return { client, calls };
}

test("inserts under the authenticated owner and lets the database assign row id/date", async () => {
  const { client, calls } = fakeClient([{ data: { id: "saved-id" }, error: null }]);
  assert.deepEqual(await saveBudget(client, "owner-a", snapshot), { id: "saved-id" });
  assert.deepEqual(calls.find((call) => call.method === "insert")?.args, [{
    user_id: "owner-a", budget: snapshot.budget, logo: null, theme_color: snapshot.themeColor,
  }]);
});

test("retries return existing identical snapshots without updating or duplicating history", async () => {
  const { client, calls } = fakeClient([
    { data: null, error: { code: "23505" } },
    { data: { id: "original-id", budget: snapshot.budget, logo: null, theme_color: snapshot.themeColor }, error: null },
  ]);
  assert.deepEqual(await saveBudget(client, "owner-a", snapshot), { id: "original-id" });
  assert.equal(calls.filter((call) => call.method === "insert").length, 1);
  assert.ok(calls.some((call) => call.method === "eq" && call.args[0] === "user_id" && call.args[1] === "owner-a"));
});

test("retry with changed snapshot is a conflict, never a silent overwrite", async () => {
  const { client } = fakeClient([
    { data: null, error: { code: "23505" } },
    { data: { id: "original-id", budget: { ...snapshot.budget, companyName: "Changed" }, logo: null, theme_color: snapshot.themeColor }, error: null },
  ]);
  await assert.rejects(saveBudget(client, "owner-a", snapshot), { status: 409 });
});

test("list and detail queries always filter by owner, paginate, and hide missing/foreign records", async () => {
  const list = fakeClient([{ data: [], error: null, count: 0 }]);
  assert.deepEqual(await listBudgets(list.client, "owner-b", 2, "Ana"), { budgets: [], total: 0, page: 2, pageSize: 20 });
  assert.ok(list.calls.some((call) => call.method === "eq" && call.args[0] === "user_id" && call.args[1] === "owner-b"));
  assert.deepEqual(list.calls.find((call) => call.method === "range")?.args, [20, 39]);
  const detail = fakeClient([{ data: null, error: null }]);
  await assert.rejects(getBudget(detail.client, "owner-b", "foreign-id"), { status: 404 });
  assert.ok(detail.calls.some((call) => call.method === "eq" && call.args[0] === "user_id" && call.args[1] === "owner-b"));
});

test("database failures do not expose query, table or provider internals", async () => {
  const { client } = fakeClient([{ data: null, error: { message: "sensitive backend SQL", code: "42P01" } }]);
  await assert.rejects(listBudgets(client, "owner-a", 1, ""), (error: unknown) => {
    assert.ok(error instanceof Error);
    assert.doesNotMatch(error.message, /sensitive|SQL|42P01/);
    return true;
  });
});
