import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";

const MOCK = "http://127.0.0.1:55431";
const ORIGIN = "http://127.0.0.1:3100";
const PASSWORD = "uma senha de teste segura";

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill("ana@example.test");
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Novo orçamento", exact: true })).toBeVisible();
}

async function downloadPdf(page: Page) {
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("button", { name: "PDF", exact: true }).click();
  const download = await downloadEvent;
  expect(download.suggestedFilename()).toMatch(/^orcamento-.+\.pdf$/);
  expect(await download.failure()).toBeNull();
  const path = await download.path();
  expect(path).not.toBeNull();
  const bytes = await readFile(path!);
  expect(bytes.subarray(0, 5).toString()).toBe("%PDF-");
  expect(bytes.length).toBeGreaterThan(10_000);
  return { filename: download.suggestedFilename(), bytes: bytes.length };
}

test.beforeEach(async ({ request }) => {
  const response = await request.post(`${MOCK}/__test/reset`);
  expect(response.ok()).toBeTruthy();
});

test("private pages and APIs reject anonymous access and prohibit caching", async ({ page, request }) => {
  for (const path of ["/", "/historico", "/historico/11111111-1111-4111-8111-111111111111"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/login\?/);
    await expect(page.getByRole("heading", { name: "Bem-vindo de volta" })).toBeVisible();
  }
  for (const path of ["/api/budgets", "/api/budgets/11111111-1111-4111-8111-111111111111"]) {
    const response = await request.get(path);
    expect(response.status()).toBe(401);
    expect(response.headers()["cache-control"]).toContain("no-store");
    expect(response.headers()["x-content-type-options"]).toBe("nosniff");
    expect(response.headers()["x-frame-options"]).toBe("DENY");
  }
  const crossOrigin = await request.post("/api/budgets", { headers: { Origin: "https://attacker.example" }, data: {} });
  expect(crossOrigin.status()).toBe(403);
  const anonymousPost = await request.post("/api/budgets", { headers: { Origin: ORIGIN }, data: {} });
  expect(anonymousPost.status()).toBe(401);
  await page.goto("/auth/callback?code=invalid&next=https://attacker.example");
  await expect(page).toHaveURL(`${ORIGIN}/login?error=link`);
});

test("login, signup and recovery show useful validation and generic outcomes", async ({ page, request }) => {
  await page.goto("/login");
  await page.getByLabel("E-mail", { exact: true }).fill("ana@example.test");
  await page.getByLabel("Senha", { exact: true }).fill("wrong-password");
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Não foi possível entrar");
  await page.getByRole("link", { name: "Cadastre-se" }).click();
  await page.getByLabel("Nome completo").fill("Ana Teste");
  await page.getByLabel("E-mail", { exact: true }).fill("nova@example.test");
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirme a senha").fill("outra senha de teste");
  await page.getByRole("button", { name: "Criar conta", exact: true }).click();
  await expect(page.getByRole("alert")).toHaveText("As senhas não coincidem.");
  expect((await (await request.get(`${MOCK}/__test/state`)).json()).signupCalls).toBe(0);
  await page.getByLabel("Confirme a senha").fill(PASSWORD);
  await page.getByRole("button", { name: "Criar conta", exact: true }).click();
  await expect(page.getByRole("status")).toContainText("receberá um e-mail de confirmação");
  await page.goto("/recuperar-senha");
  await page.getByLabel("E-mail", { exact: true }).fill("nao-existe@example.test");
  await page.getByRole("button", { name: "Enviar link de recuperação" }).click();
  await expect(page.getByRole("status")).toContainText("Se houver uma conta com esse e-mail");
  const state = await (await request.get(`${MOCK}/__test/state`)).json();
  expect(state.signupCalls).toBe(1);
  expect(state.recoveryCalls).toBe(1);
});

test("saved budget survives reload with identical preview, logo, theme, date and downloadable PDF", async ({ page, request }, testInfo) => {
  await login(page);
  await page.getByPlaceholder("Nome da Empresa / Profissional").fill("Elétrica Teste");
  await page.getByPlaceholder("Nome completo do cliente").fill("Cliente Histórico E2E");
  await page.getByPlaceholder("Telefone / Celular com DDD").fill("11987654321");
  await page.getByPlaceholder("Descreva brevemente o que será realizado...").fill("Instalação elétrica com conferência final.");
  const logoBytes = await readFile("public/favicon.png");
  await page.locator('input[type="file"]').setInputFiles({ name: "logo.png", mimeType: "image/png", buffer: logoBytes });
  await expect(page.getByText("Logo adicionada", { exact: true })).toBeVisible();
  await page.locator("button.bg-emerald-600").click();
  await page.getByRole("button", { name: "Adicionar Serviço", exact: true }).click();
  await page.getByPlaceholder("Ex: Instalação de fiação geral...").fill("Instalação de tomadas");
  await page.getByPlaceholder("0,00").fill("125.50");
  await page.getByRole("button", { name: "Adicionar na Lista" }).click();
  await page.getByRole("button", { name: "Concluir e Inserir (1)" }).click();
  // A failed save must keep the draft and must not falsely report success.
  await request.post(`${MOCK}/__test/fail-save`);
  await page.getByRole("button", { name: "Gerar Orçamento", exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("Não foi possível salvar");
  await expect(page.getByPlaceholder("Nome completo do cliente")).toHaveValue("Cliente Histórico E2E");
  await page.getByRole("button", { name: "Gerar Orçamento", exact: true }).click();
  const preview = page.locator('div.relative[style*="min-height: 1123px"]');
  await expect(preview).toBeVisible();
  await expect(preview).toContainText("Cliente Histórico E2E");
  await expect(preview.locator(".from-emerald-700")).toBeVisible();
  const originalText = await preview.innerText();
  const originalLogo = await preview.getByAltText("Logomarca da empresa").getAttribute("src");
  expect(originalLogo).toBe(`data:image/png;base64,${logoBytes.toString("base64")}`);
  const screenshot = await preview.screenshot({ animations: "disabled" });
  await testInfo.attach("preview-original", { body: screenshot, contentType: "image/png" });
  const originalPdf = await downloadPdf(page);
  const state = await (await request.get(`${MOCK}/__test/state`)).json();
  expect(state.rows).toHaveLength(1);
  expect(state.saveCalls).toBe(2);
  expect(state.rows[0].theme_color).toBe("from-emerald-700 to-emerald-500");
  expect(state.rows[0].budget.grandTotal).toBe(125.5);
  expect(originalText).toContain(new Date(state.rows[0].budget.date).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo" }));
  await page.goto("/historico");
  await page.reload();
  await expect(page.getByRole("heading", { name: "Histórico de orçamentos" })).toBeVisible();
  await page.getByRole("link", { name: /Cliente Histórico E2E/ }).click();
  await expect(page).toHaveURL(`${ORIGIN}/historico/${state.rows[0].id}`);
  await expect(preview).toBeVisible();
  await expect(preview).toHaveText(originalText, { useInnerText: true });
  await expect(preview.getByAltText("Logomarca da empresa")).toHaveAttribute("src", originalLogo!);
  await expect(preview.locator(".from-emerald-700")).toBeVisible();
  const restoredScreenshot = await preview.screenshot({ animations: "disabled" });
  await testInfo.attach("preview-restored", { body: restoredScreenshot, contentType: "image/png" });
  expect(restoredScreenshot.equals(screenshot), "Restored preview must preserve the original pixels").toBeTruthy();
  const restoredPdf = await downloadPdf(page);
  expect(restoredPdf.filename).toBe(originalPdf.filename);
  expect(restoredPdf.bytes).toBe(originalPdf.bytes);
  await page.goto("/historico");
  await page.getByRole("button", { name: "Sair", exact: true }).click();
  await expect(page).toHaveURL(`${ORIGIN}/login`);
  await page.goto(`/historico/${state.rows[0].id}`);
  await expect(page).toHaveURL(/\/login\?/);
  const afterLogout = await page.request.get("/api/budgets");
  expect(afterLogout.status()).toBe(401);
});
