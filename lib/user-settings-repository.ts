import type { SupabaseClient } from "@supabase/supabase-js";
import { DEFAULT_USER_SETTINGS, type UserSettingsPatch } from "@/lib/user-settings-schema";

const COLUMNS = "company_name,company_doc_type,company_document,logo,theme_color";

function fromDatabase(row: Record<string, unknown>) {
  return {
    companyName: row.company_name as string,
    companyDocType: row.company_doc_type as "cpf" | "cnpj",
    companyDocument: row.company_document as string,
    logo: row.logo as string | null,
    themeColor: row.theme_color as string,
  };
}

function toDatabase(patch: UserSettingsPatch) {
  const columns: Record<string, unknown> = {};
  if (patch.companyName !== undefined) columns.company_name = patch.companyName;
  if (patch.companyDocType !== undefined) columns.company_doc_type = patch.companyDocType;
  if (patch.companyDocument !== undefined) columns.company_document = patch.companyDocument;
  if (patch.logo !== undefined) columns.logo = patch.logo;
  if (patch.themeColor !== undefined) columns.theme_color = patch.themeColor;
  return columns;
}

export async function getUserSettings(client: SupabaseClient, userId: string) {
  const { data, error } = await client.from("user_settings").select(COLUMNS).eq("user_id", userId).maybeSingle();
  if (error) throw new Error("Could not load account settings.");
  return data ? fromDatabase(data) : DEFAULT_USER_SETTINGS;
}

export async function updateUserSettings(client: SupabaseClient, userId: string, patch: UserSettingsPatch) {
  const values = toDatabase(patch);
  const { data: existing, error: readError } = await client.from("user_settings").select("user_id").eq("user_id", userId).maybeSingle();
  if (readError) throw new Error("Could not read account settings.");

  if (existing) {
    const { data, error } = await client.from("user_settings").update(values).eq("user_id", userId).select(COLUMNS).single();
    if (error || !data) throw new Error("Could not update account settings.");
    return fromDatabase(data);
  }

  const insert = {
    user_id: userId,
    company_name: patch.companyName ?? DEFAULT_USER_SETTINGS.companyName,
    company_doc_type: patch.companyDocType ?? DEFAULT_USER_SETTINGS.companyDocType,
    company_document: patch.companyDocument ?? DEFAULT_USER_SETTINGS.companyDocument,
    logo: patch.logo !== undefined ? patch.logo : DEFAULT_USER_SETTINGS.logo,
    theme_color: patch.themeColor ?? DEFAULT_USER_SETTINGS.themeColor,
  };
  const { data, error } = await client.from("user_settings").insert(insert).select(COLUMNS).single();
  if (!error && data) return fromDatabase(data);

  // Two rapid first edits can race before the single settings row exists.
  if (error?.code === "23505") {
    const { data: updated, error: updateError } = await client.from("user_settings").update(values)
      .eq("user_id", userId).select(COLUMNS).single();
    if (!updateError && updated) return fromDatabase(updated);
  }
  throw new Error("Could not create account settings.");
}
