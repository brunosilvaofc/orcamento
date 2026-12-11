import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";

test("migration executes twice and real Postgres RLS isolates owners and denies anonymous/mutation access", async () => {
  const database = new PGlite();
  try {
    // Reproduce only the roles/auth.uid() contract needed by these policies.
    // This is an isolated PostgreSQL engine, not a connection to hosted Supabase.
    await database.exec(`
      create role anon;
      create role authenticated;
      create schema auth;
      create table auth.users (id uuid primary key, email text);
      create function auth.uid() returns uuid language sql stable as $$
        select (nullif(current_setting('request.jwt.claims', true), '')::jsonb ->> 'sub')::uuid
      $$;
      grant usage on schema public, auth to anon, authenticated;
      grant execute on function auth.uid() to anon, authenticated;
    `);
    const migration = await readFile(new URL("../supabase/migrations/202612110001_create_budgets.sql", import.meta.url), "utf8");
    await database.exec(migration);
    await database.exec(migration);
    const policies = await database.query<{ policyname: string; cmd: string }>(
      "select policyname, cmd from pg_policies where schemaname = 'public' and tablename = 'budgets' order by policyname",
    );
    assert.deepEqual(policies.rows, [
      { policyname: "budgets_insert_own", cmd: "INSERT" },
      { policyname: "budgets_select_own", cmd: "SELECT" },
    ]);
    const script = await readFile(new URL("../supabase/tests/budgets_rls.sql", import.meta.url), "utf8");
    const results = await database.exec(script);
    assert.deepEqual(results.at(-1)?.rows, [{ resultado: "OK: proprietário isolado, acesso anônimo bloqueado e histórico imutável." }]);
    const users = await database.query<{ count: number }>("select count(*)::int as count from auth.users");
    const budgets = await database.query<{ count: number }>("select count(*)::int as count from public.budgets");
    assert.equal(users.rows[0].count, 0, "test users must be rolled back");
    assert.equal(budgets.rows[0].count, 0, "test budgets must be rolled back");
  } finally {
    await database.close();
  }
});
