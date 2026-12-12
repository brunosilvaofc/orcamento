import { z } from "zod";

export const MAX_LOGO_BYTES = 2 * 1024 * 1024;
export const MAX_BUDGET_BODY_BYTES = 3 * 1024 * 1024;
export const BUDGET_PAGE_SIZE = 20;

export const BUDGET_THEMES = [
  "from-blue-700 to-blue-500",
  "from-emerald-700 to-emerald-500",
  "from-red-700 to-red-500",
  "from-orange-600 to-orange-400",
  "from-slate-900 to-slate-700",
  "from-purple-700 to-purple-500",
  "from-primary to-[#FFD54F]",
] as const;

const text = (max: number) => z.string().max(max);
const requiredText = (max: number) => text(max).refine((value) => value.trim().length > 0, "Campo obrigatório.");
const money = z.number().finite().nonnegative().max(1_000_000_000);
const quantity = z.number().finite().positive().max(1_000_000);

export const pixPaymentSchema = z.object({
  keyType: z.enum(["cpf", "cnpj", "email", "phone", "random"]),
  key: requiredText(77),
  merchantName: requiredText(25),
  merchantCity: requiredText(15),
}).strict().superRefine((pix, context) => {
  const sanitizedLabel = (value: string) => value.normalize("NFD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^A-Za-z0-9 .,'&()\-/]/g, " ").replace(/\s+/g, " ").trim();
  if (!sanitizedLabel(pix.merchantName)) context.addIssue({ code: z.ZodIssueCode.custom, path: ["merchantName"], message: "Informe um nome de recebedor válido." });
  if (!sanitizedLabel(pix.merchantCity)) context.addIssue({ code: z.ZodIssueCode.custom, path: ["merchantCity"], message: "Informe uma cidade válida." });
  const digits = pix.key.replace(/\D/g, "");
  const valid = pix.keyType === "cpf" ? digits.length === 11
    : pix.keyType === "cnpj" ? digits.length === 14
    : pix.keyType === "email" ? z.string().email().safeParse(pix.key).success
    : pix.keyType === "phone" ? [10, 11, 12, 13].includes(digits.length)
    : /^[0-9a-f]{8}-?[0-9a-f]{4}-?[1-8][0-9a-f]{3}-?[89ab][0-9a-f]{3}-?[0-9a-f]{12}$/i.test(pix.key);
  if (!valid) context.addIssue({ code: z.ZodIssueCode.custom, path: ["key"], message: "Confira o formato da chave Pix." });
});

// Keep the original floating-point values: these are also used by the PDF.
function closeEnough(actual: number, expected: number) {
  return Math.abs(actual - expected) <= Math.max(0.000001, Math.abs(expected) * Number.EPSILON * 16);
}

const serviceSchema = z.object({
  id: requiredText(100),
  name: requiredText(500),
  unitPrice: money,
  quantity,
  total: money,
}).strict().superRefine((service, context) => {
  if (!closeEnough(service.total, service.unitPrice * service.quantity)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["total"], message: "Total do serviço inválido." });
  }
});

const materialSchema = z.object({
  id: requiredText(100),
  name: requiredText(500),
  unit: requiredText(30),
  unitPrice: money,
  quantity,
  profitMargin: z.number().finite().nonnegative().max(1000).optional(),
  total: money,
}).strict().superRefine((material, context) => {
  const expected = material.unitPrice * material.quantity * (1 + (material.profitMargin ?? 0) / 100);
  if (!closeEnough(material.total, expected)) {
    context.addIssue({ code: z.ZodIssueCode.custom, path: ["total"], message: "Total do material inválido." });
  }
});

export const budgetSchema = z.object({
  id: z.string().min(1).max(100).regex(/^[a-zA-Z0-9_-]+$/),
  date: z.string().datetime({ offset: true }),
  client: z.object({
    name: requiredText(200),
    phone: requiredText(30),
    email: z.string().email().max(254).optional(),
    address: text(500).optional(),
    document: text(30).optional(),
  }).strict(),
  services: z.array(serviceSchema).min(1).max(200),
  materials: z.array(materialSchema).max(200),
  servicesTotal: money,
  materialsTotal: money,
  grandTotal: money,
  warranty: text(500),
  validity: text(500),
  paymentMethods: text(1000),
  observations: text(10000).optional(),
  companyName: text(200).optional(),
  companyCNPJ: text(30).optional(),
  description: text(10000).optional(),
  pixPayment: pixPaymentSchema.optional(),
}).strict().superRefine((budget, context) => {
  const servicesTotal = budget.services.reduce((total, service) => total + service.total, 0);
  const materialsTotal = budget.materials.reduce((total, material) => total + material.total, 0);
  for (const [field, expected] of [
    ["servicesTotal", servicesTotal],
    ["materialsTotal", materialsTotal],
    ["grandTotal", servicesTotal + materialsTotal],
  ] as const) {
    if (!closeEnough(budget[field], expected)) {
      context.addIssue({ code: z.ZodIssueCode.custom, path: [field], message: "Os totais do orçamento não conferem." });
    }
  }
});

function isSafeLogo(value: string) {
  const match = /^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(value);
  if (!match) return false;
  const [, mime, base64] = match;
  if (base64.length % 4 !== 0) return false;
  const bytes = base64.length * 3 / 4 - (base64.endsWith("==") ? 2 : base64.endsWith("=") ? 1 : 0);
  if (bytes > MAX_LOGO_BYTES) return false;
  const header = atob(base64.slice(0, 24));
  if (mime === "png") return header.startsWith("\x89PNG\r\n\x1a\n");
  if (mime === "jpeg") return header.startsWith("\xff\xd8\xff");
  return header.startsWith("RIFF") && header.slice(8, 12) === "WEBP";
}

export const logoDataSchema = z.string().max(Math.ceil(MAX_LOGO_BYTES / 3) * 4 + 30)
  .refine(isSafeLogo, "Use uma logo PNG, JPG ou WebP de até 2 MB.")
  .nullable();

export const budgetSnapshotSchema = z.object({
  budget: budgetSchema,
  logo: logoDataSchema,
  themeColor: z.enum(BUDGET_THEMES),
}).strict();

export type BudgetSnapshot = z.infer<typeof budgetSnapshotSchema>;

export const historyQuerySchema = z.object({
  page: z.coerce.number().int().min(1).max(100000).default(1),
  q: z.string().trim().max(100).default(""),
});

export const budgetRecordIdSchema = z.string().uuid();

// PostgREST's OR syntax has its own delimiters. Search text cannot introduce filters.
export function safeHistorySearch(value: string) {
  return value.replace(/[,()%*\\"\x00-\x1f\x7f]/g, " ").replace(/\s+/g, " ").trim();
}
