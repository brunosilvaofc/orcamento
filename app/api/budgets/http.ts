import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BudgetRepositoryError } from "@/lib/budget-repository";
import { MAX_BUDGET_BODY_BYTES } from "@/lib/budget-schema";

export function json(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store, max-age=0", Vary: "Cookie" } });
}

export async function authenticatedClient(request: Request, requireExpectedUser = false) {
  if (!isSupabaseConfigured()) throw new BudgetRepositoryError(503, "O sistema ainda não está configurado. Entre em contato com o responsável.");
  const client = await createClient();
  const { data: { user }, error } = await client.auth.getUser();
  if (error || !user) throw new BudgetRepositoryError(401, "Sua sessão expirou. Entre novamente para continuar.");
  const expectedUser = request.headers.get("x-expected-user-id");
  if ((requireExpectedUser || expectedUser) && expectedUser !== user.id) {
    throw new BudgetRepositoryError(401, "Sua conta mudou. Entre novamente antes de continuar.");
  }
  return { client, user };
}

export function apiError(error: unknown) {
  if (error instanceof BudgetRepositoryError) return json({ error: error.message }, error.status);
  return json({ error: "O serviço está indisponível no momento. Tente novamente." }, 503);
}

export function assertSameOrigin(request: Request) {
  const origin = request.headers.get("origin");
  if (!origin || origin !== new URL(request.url).origin || request.headers.get("sec-fetch-site") === "cross-site") {
    throw new BudgetRepositoryError(403, "Origem da solicitação inválida.");
  }
}

export async function readBoundedJson(request: Request, maxBytes = MAX_BUDGET_BODY_BYTES) {
  if (request.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    throw new BudgetRepositoryError(415, "Envie os dados no formato JSON.");
  }
  const declaredLength = request.headers.get("content-length");
  if (declaredLength && (!/^\d+$/.test(declaredLength) || Number(declaredLength) > maxBytes)) {
    throw new BudgetRepositoryError(413, "O orçamento excede o tamanho permitido.");
  }
  if (!request.body) throw new BudgetRepositoryError(400, "Informe os dados do orçamento.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let length = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      length += value.byteLength;
      if (length > maxBytes) {
        await reader.cancel();
        throw new BudgetRepositoryError(413, "O orçamento excede o tamanho permitido.");
      }
      chunks.push(value);
    }
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(length);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.length; }
  try {
    return JSON.parse(new TextDecoder("utf-8", { fatal: true }).decode(bytes)) as unknown;
  } catch {
    throw new BudgetRepositoryError(400, "Os dados enviados não são um JSON válido.");
  }
}
