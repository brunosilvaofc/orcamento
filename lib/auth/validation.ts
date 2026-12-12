import { z } from "zod";

export const emailSchema = z.string().trim().email("Informe um e-mail válido.").max(254, "O e-mail é muito longo.");
export const passwordSchema = z.string().min(12, "Use uma senha com pelo menos 12 caracteres.").max(128, "Use uma senha com até 128 caracteres.");
export const signupSchema = z.object({
  name: z.string().trim().min(2, "Informe seu nome completo.").max(120, "Use um nome com até 120 caracteres."),
  email: emailSchema,
  password: passwordSchema,
  confirmation: z.string(),
  privacyAcknowledged: z.boolean().refine((value) => value, "Leia e confirme o Aviso de Privacidade para continuar."),
}).refine((data) => data.password === data.confirmation, {
  path: ["confirmation"],
  message: "As senhas não coincidem.",
});
export const resetPasswordSchema = z.object({
  password: passwordSchema,
  confirmation: z.string(),
}).refine((data) => data.password === data.confirmation, {
  path: ["confirmation"],
  message: "As senhas não coincidem.",
});
