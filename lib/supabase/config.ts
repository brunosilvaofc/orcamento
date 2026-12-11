export function getSupabaseConfig() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const publishableKey = (
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  )?.trim();

  if (!url || !publishableKey) {
    throw new Error("A conexão com o Supabase ainda não foi configurada.");
  }

  const parsed = new URL(url);
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(parsed.hostname);
  if (parsed.username || parsed.password || (parsed.protocol !== "https:" && !(local && parsed.protocol === "http:"))) {
    throw new Error("A URL do Supabase deve usar HTTPS.");
  }
  // Only public keys belong in NEXT_PUBLIC_*; never accept privileged credentials.
  if (!publishableKey.startsWith("sb_publishable_")) {
    try {
      const payload = publishableKey.split(".")[1];
      const normalized = payload.replace(/-/g, "+").replace(/_/g, "/");
      const claims = JSON.parse(atob(normalized));
      if (claims.role !== "anon") throw new Error();
    } catch {
      throw new Error("Configure somente a chave pública publishable ou anon do Supabase.");
    }
  }

  return { url: parsed.origin, publishableKey };
}

export function isSupabaseConfigured() {
  try {
    getSupabaseConfig();
    return true;
  } catch {
    return false;
  }
}
