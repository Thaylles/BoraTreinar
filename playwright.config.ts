import { defineConfig, devices } from "@playwright/test";

/**
 * Testes de ponta a ponta: simulam uma pessoa usando o site (cadastro, convite, ficha, treino).
 * Rodam SEMPRE contra um Supabase local e descartável (`npx supabase start`), nunca contra produção.
 * Como rodar: veja e2e/README.md.
 */
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(supabaseUrl)) {
  throw new Error(
    "Os testes de ponta a ponta só rodam contra o Supabase local (NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321). " +
      "Nunca aponte para o banco de produção.",
  );
}

const PORT = Number(process.env.E2E_PORT ?? 3200);
const baseURL = `http://localhost:${PORT}`;

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL,
    ...devices["Pixel 7"],
    locale: "pt-BR",
    timezoneId: "America/Sao_Paulo",
    trace: "retain-on-failure",
    screenshot: "only-on-failure",
    // Nesta máquina de desenvolvimento o Chromium já vem instalado nesse caminho.
    launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {},
  },
  webServer: {
    command: process.env.CI ? `npm run build && npx next start -p ${PORT}` : `npx next dev -p ${PORT}`,
    url: `${baseURL}/entrar`,
    reuseExistingServer: !process.env.CI,
    timeout: 300_000,
    env: { NEXT_PUBLIC_APP_URL: baseURL },
  },
});
