import { z } from "zod";
import { BUDGET_THEMES, logoDataSchema } from "@/lib/budget-schema";

export type UserSettings = {
  companyName: string;
  companyDocType: "cpf" | "cnpj";
  companyDocument: string;
  logo: string | null;
  themeColor: (typeof BUDGET_THEMES)[number];
  pixKeyType: "cpf" | "cnpj" | "email" | "phone" | "random";
  pixKey: string;
  pixMerchantName: string;
  pixMerchantCity: string;
};

export const DEFAULT_USER_SETTINGS: UserSettings = {
  companyName: "",
  companyDocType: "cnpj" as const,
  companyDocument: "",
  logo: null as string | null,
  themeColor: BUDGET_THEMES[0],
  pixKeyType: "cpf" as const,
  pixKey: "",
  pixMerchantName: "",
  pixMerchantCity: "",
};

export const userSettingsPatchSchema = z.object({
  companyName: z.string().max(200).optional(),
  companyDocType: z.enum(["cpf", "cnpj"]).optional(),
  companyDocument: z.string().max(30).optional(),
  logo: logoDataSchema.optional(),
  themeColor: z.enum(BUDGET_THEMES).optional(),
  pixKeyType: z.enum(["cpf", "cnpj", "email", "phone", "random"]).optional(),
  pixKey: z.string().max(77).optional(),
  pixMerchantName: z.string().max(25).optional(),
  pixMerchantCity: z.string().max(15).optional(),
}).strict().refine((settings) => Object.keys(settings).length > 0, "Informe ao menos uma configuração.");

export type UserSettingsPatch = z.infer<typeof userSettingsPatchSchema>;
