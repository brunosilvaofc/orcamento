import test from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "../lib/auth/redirect";
import { signupSchema, resetPasswordSchema } from "../lib/auth/validation";
import { getSupabaseConfig, isSupabaseConfigured } from "../lib/supabase/config";

test("auth redirects accept only local application routes", () => {
  for (const value of ["https://attacker.example", "//attacker.example", "/\\attacker.example", "/auth/callback", "/%2f%2fattacker.example", "/historico/../../login", "javascript:alert(1)"]) {
    assert.equal(safeNextPath(value), "/", value);
  }
  assert.equal(safeNextPath("/historico?page=2"), "/historico?page=2");
  assert.equal(safeNextPath("/redefinir-senha"), "/redefinir-senha");
});

test("registration and password reset reject weak or mismatched passwords", () => {
  const valid = { name: "Ana Silva", email: "ana@example.com", password: "uma frase bem longa", confirmation: "uma frase bem longa" };
  assert.equal(signupSchema.safeParse(valid).success, true);
  assert.equal(signupSchema.safeParse({ ...valid, email: "invalid" }).success, false);
  assert.equal(signupSchema.safeParse({ ...valid, password: "123456", confirmation: "123456" }).success, false);
  assert.equal(resetPasswordSchema.safeParse({ password: valid.password, confirmation: "outra frase bem longa" }).success, false);
});

test("Supabase configuration rejects privileged keys and insecure remote URLs", () => {
  const saved = {
    url: process.env.NEXT_PUBLIC_SUPABASE_URL,
    publicKey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    anon: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
  };
  try {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://project.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_secret_do_not_expose";
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    assert.equal(isSupabaseConfigured(), false);
    const payload = Buffer.from(JSON.stringify({ role: "service_role" })).toString("base64url");
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = `header.${payload}.signature`;
    assert.equal(isSupabaseConfigured(), false);
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "sb_publishable_test";
    assert.equal(getSupabaseConfig().url, "https://project.supabase.co");
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://project.supabase.co";
    assert.equal(isSupabaseConfigured(), false);
    process.env.NEXT_PUBLIC_SUPABASE_URL = "http://localhost:54321";
    assert.equal(isSupabaseConfigured(), true);
  } finally {
    for (const [key, value] of Object.entries({ NEXT_PUBLIC_SUPABASE_URL: saved.url, NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: saved.publicKey, NEXT_PUBLIC_SUPABASE_ANON_KEY: saved.anon })) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
  }
});
