/**
 * Test-only HTTP stand-in for Supabase Auth and PostgREST. This exercises the real
 * browser SDK, SSR cookies, proxy, API validation, repository and UI. It does not
 * establish correctness of hosted Supabase or RLS; SQL policies have separate tests.
 */
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { randomUUID } from "node:crypto";
import type { BudgetSnapshot } from "../../lib/budget-schema";

if (process.env.PLAYWRIGHT_MOCK_SUPABASE !== "1") {
  throw new Error("This fixture must only be launched by the Playwright test configuration.");
}

const PASSWORD = "uma senha de teste segura";
const user = {
  id: "11111111-1111-4111-8111-111111111111",
  aud: "authenticated",
  role: "authenticated",
  email: "ana@example.test",
  email_confirmed_at: "2026-01-01T12:00:00.000Z",
  confirmed_at: "2026-01-01T12:00:00.000Z",
  created_at: "2026-01-01T12:00:00.000Z",
  updated_at: "2026-01-01T12:00:00.000Z",
  app_metadata: { provider: "email", providers: ["email"] },
  user_metadata: { full_name: "Ana Teste" },
  identities: [],
};
type RecordRow = {
  id: string;
  user_id: string;
  budget: BudgetSnapshot["budget"];
  logo: string | null;
  theme_color: string;
  budget_number: string;
  client_name: string;
  grand_total: number;
  created_at: string;
};
const sessions = new Set<string>();
const refreshTokens = new Set<string>();
let rows: RecordRow[] = [];
let signupCalls = 0;
let recoveryCalls = 0;
let saveCalls = 0;
let failNextSave = false;

function send(response: ServerResponse, status: number, body: unknown, headers: Record<string, string> = {}) {
  response.writeHead(status, { "Content-Type": "application/json", "Cache-Control": "no-store", ...headers });
  response.end(status === 204 ? undefined : JSON.stringify(body));
}

async function readBody(request: IncomingMessage): Promise<Record<string, unknown>> {
  let body = "";
  for await (const chunk of request) body += String(chunk);
  return body ? JSON.parse(body) : {};
}

function issueSession() {
  const now = Math.floor(Date.now() / 1000);
  const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const accessToken = `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: user.id, aud: "authenticated", role: "authenticated", email: user.email, iat: now, exp: now + 3600, session_id: randomUUID() })}.${Buffer.from("test-signature-not-valid-outside-this-fixture").toString("base64url")}`;
  const refreshToken = randomUUID();
  sessions.add(accessToken);
  refreshTokens.add(refreshToken);
  return { access_token: accessToken, token_type: "bearer", expires_in: 3600, expires_at: now + 3600, refresh_token: refreshToken, user };
}

function authenticated(request: IncomingMessage) {
  return sessions.has(request.headers.authorization?.replace(/^Bearer /i, "") ?? "");
}

function selectColumns(row: RecordRow, select: string | null) {
  if (!select || select === "*") return row;
  return Object.fromEntries(select.split(",").map((key) => [key, row[key as keyof RecordRow]]));
}

const server = createServer(async (request, response) => {
  response.setHeader("Access-Control-Allow-Origin", "http://127.0.0.1:3100");
  response.setHeader("Access-Control-Allow-Headers", "authorization, apikey, content-type, x-client-info, x-supabase-api-version, prefer, range, range-unit");
  response.setHeader("Access-Control-Allow-Methods", "GET, POST, PUT, OPTIONS");
  response.setHeader("Access-Control-Expose-Headers", "Content-Range");
  if (request.method === "OPTIONS") { send(response, 204, null); return; }
  const url = new URL(request.url ?? "/", "http://127.0.0.1:55431");
  try {
    if (url.pathname === "/health") { send(response, 200, { ok: true }); return; }
    if (url.pathname === "/__test/reset" && request.method === "POST") {
      rows = []; sessions.clear(); refreshTokens.clear(); signupCalls = 0; recoveryCalls = 0; saveCalls = 0; failNextSave = false;
      send(response, 200, { ok: true }); return;
    }
    if (url.pathname === "/__test/fail-save" && request.method === "POST") { failNextSave = true; send(response, 200, { ok: true }); return; }
    if (url.pathname === "/__test/state") { send(response, 200, { rows, signupCalls, recoveryCalls, saveCalls }); return; }
    if (url.pathname === "/auth/v1/token") {
      const body = await readBody(request);
      const passwordLogin = url.searchParams.get("grant_type") === "password" && body.email === user.email && body.password === PASSWORD;
      const refresh = url.searchParams.get("grant_type") === "refresh_token" && typeof body.refresh_token === "string" && refreshTokens.has(body.refresh_token);
      if (!passwordLogin && !refresh) { send(response, 400, { code: "invalid_credentials", message: "Invalid login credentials" }); return; }
      send(response, 200, issueSession()); return;
    }
    if (url.pathname === "/auth/v1/signup") {
      signupCalls++;
      const body = await readBody(request);
      send(response, 200, { ...user, id: randomUUID(), email: body.email, email_confirmed_at: null, confirmed_at: null }); return;
    }
    if (url.pathname === "/auth/v1/recover") { recoveryCalls++; send(response, 200, {}); return; }
    if (url.pathname === "/auth/v1/user") {
      if (!authenticated(request)) { send(response, 401, { code: "bad_jwt", message: "Invalid JWT" }); return; }
      send(response, 200, user); return;
    }
    if (url.pathname === "/auth/v1/logout") {
      sessions.delete(request.headers.authorization?.replace(/^Bearer /i, "") ?? "");
      send(response, 204, null); return;
    }
    if (url.pathname === "/rest/v1/budgets") {
      if (!authenticated(request)) { send(response, 401, { code: "42501", message: "Authentication required" }); return; }
      if (request.method === "POST") {
        saveCalls++;
        if (failNextSave) { failNextSave = false; send(response, 503, { message: "Simulated unavailable database" }); return; }
        const body = await readBody(request);
        if (body.user_id !== user.id) { send(response, 403, { code: "42501", message: "Ownership check" }); return; }
        const budget = body.budget as BudgetSnapshot["budget"];
        if (rows.some((row) => row.user_id === user.id && row.budget_number === budget.id)) {
          send(response, 409, { code: "23505", message: "Duplicate budget number" }); return;
        }
        const row: RecordRow = {
          id: randomUUID(), user_id: user.id, budget, logo: body.logo as string | null, theme_color: body.theme_color as string,
          budget_number: budget.id, client_name: budget.client.name, grand_total: budget.grandTotal, created_at: new Date().toISOString(),
        };
        rows.push(row);
        const result = selectColumns(row, url.searchParams.get("select"));
        send(response, 201, request.headers.accept?.includes("vnd.pgrst.object") ? result : [result]); return;
      }
      let matches = rows.filter((row) => row.user_id === user.id);
      for (const column of ["user_id", "id", "budget_number"] as const) {
        const filter = url.searchParams.get(column);
        if (filter?.startsWith("eq.")) matches = matches.filter((row) => row[column] === filter.slice(3));
      }
      const search = url.searchParams.get("or")?.match(/client_name\.ilike\.%([^%]*)%/)?.[1];
      if (search) matches = matches.filter((row) => `${row.client_name} ${row.budget_number}`.toLowerCase().includes(search.toLowerCase()));
      matches.sort((a, b) => b.created_at.localeCompare(a.created_at));
      const total = matches.length;
      const from = Number(url.searchParams.get("offset") ?? 0);
      const limit = Number(url.searchParams.get("limit") ?? 1000);
      matches = matches.slice(from, from + limit);
      const selected = matches.map((row) => selectColumns(row, url.searchParams.get("select")));
      send(response, 200, request.headers.accept?.includes("vnd.pgrst.object") ? (selected[0] ?? null) : selected, { "Content-Range": `${from}-${from + selected.length - 1}/${total}` }); return;
    }
    send(response, 404, { message: `Unimplemented test endpoint: ${request.method} ${url.pathname}` });
  } catch {
    send(response, 500, { message: "Test fixture request failed" });
  }
});

server.listen(55431, "127.0.0.1", () => process.stdout.write("Test-only Supabase fixture listening on 127.0.0.1:55431\n"));
for (const signal of ["SIGINT", "SIGTERM"] as const) process.on(signal, () => server.close(() => process.exit(0)));
