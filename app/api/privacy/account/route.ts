import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { NextResponse } from "next/server";
import { z } from "zod";
import { apiError, assertSameOrigin, authenticatedClient, json, readBoundedJson } from "@/app/api/budgets/http";
import { BudgetRepositoryError } from "@/lib/budget-repository";
import { getSupabaseConfig } from "@/lib/supabase/config";

export const dynamic = "force-dynamic";

const deletionSchema = z.object({
  confirmation: z.literal("EXCLUIR MINHA CONTA"),
  password: z.string().min(1).max(128),
}).strict();

export async function POST(request: Request) {
  try {
    assertSameOrigin(request);
    const { client, user } = await authenticatedClient(request, true);
    const parsed = deletionSchema.safeParse(await readBoundedJson(request, 2048));
    if (!parsed.success) return json({ error: "Confirme a exclusão e informe sua senha atual." }, 400);
    if (!user.email) return json({ error: "Esta conta não possui e-mail para confirmar a exclusão." }, 400);

    const { url, publishableKey } = getSupabaseConfig();
    const verifier = createSupabaseClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
    const { data: verification, error: verificationError } = await verifier.auth.signInWithPassword({
      email: user.email,
      password: parsed.data.password,
    });
    if (verificationError || verification.user?.id !== user.id) {
      return json({ error: "A senha não foi confirmada. A conta continua ativa." }, 401);
    }

    const { error } = await client.rpc("delete_own_account");
    if (error) throw new BudgetRepositoryError(503, "Não foi possível excluir a conta agora. Tente novamente ou use o canal de privacidade.");
    return new NextResponse(null, { status: 204, headers: { "Cache-Control": "private, no-store, max-age=0" } });
  } catch (error) { return apiError(error); }
}
