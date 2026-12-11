import { defineConfig, devices } from "@playwright/test";

// These processes and credentials exist only for local browser tests. Production
// authentication is exercised unchanged against the test HTTP service.
export default defineConfig({
  testDir: "./tests/e2e",
  fullyParallel: false,
  workers: 1,
  timeout: 90_000,
  expect: { timeout: 15_000 },
  retries: 0,
  reporter: "list",
  use: {
    baseURL: "http://127.0.0.1:3100",
    timezoneId: "America/Sao_Paulo",
    locale: "pt-BR",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
  webServer: [
    {
      command: "npx tsx tests/e2e/mock-supabase.ts",
      url: "http://127.0.0.1:55431/health",
      env: { PLAYWRIGHT_MOCK_SUPABASE: "1" },
      reuseExistingServer: false,
      timeout: 30_000,
    },
    {
      command: "npm run dev -- --hostname 127.0.0.1 --port 3100",
      url: "http://127.0.0.1:3100/login",
      env: {
        NEXT_PUBLIC_SUPABASE_URL: "http://127.0.0.1:55431",
        NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: "sb_publishable_playwright_test_only",
        NEXT_PUBLIC_SUPABASE_ANON_KEY: "",
        NEXT_PUBLIC_SITE_URL: "http://127.0.0.1:3100",
        NEXT_TELEMETRY_DISABLED: "1",
      },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
});
