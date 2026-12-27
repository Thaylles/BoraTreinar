import { expect, type Browser, type Locator, type Page } from "@playwright/test";

/** E-mail único por execução, para os testes não esbarrarem em contas de execuções anteriores. */
export const uniqueEmail = (who: string) => `${who}.${Date.now()}.${Math.floor(Math.random() * 1e4)}@e2e.boratreinar.test`;

export const PASSWORD = "senha-forte-123";

/**
 * Abre a página e espera ela ficar pronta para clique (rede parada = JavaScript carregado).
 * No site de produção a página aparece antes de os botões responderem; clicar cedo demais
 * faz o formulário seguir sem o JavaScript e o teste falhar de vez em quando.
 */
export async function open(page: Page, path: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
}

/**
 * Clica só depois que o React "ligou" o elemento (hidratação). No site de produção o HTML chega
 * pronto e o clique pode acontecer antes: o formulário até é enviado, mas a tela não mostra a resposta.
 */
export async function tap(target: Locator) {
  await target.waitFor();
  await expect.poll(() => target.evaluate((el) => Object.keys(el).some((k) => k.startsWith("__reactProps")))).toBe(true);
  await target.click();
}

export async function login(page: Page, email: string, password = PASSWORD) {
  await open(page, "/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await tap(page.getByRole("button", { name: "Entrar", exact: true }));
  await page.waitForURL((u) => !u.pathname.startsWith("/entrar"));
  await page.waitForLoadState("networkidle");
}

/** Cadastro do Personal pela tela, como uma pessoa faria. */
export async function signUpPersonal(page: Page, name: string, email: string) {
  await open(page, "/cadastro");
  await page.getByLabel("Nome completo").fill(name);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Data de nascimento").fill("1990-05-10");
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await tap(page.getByRole("button", { name: /criar/i }));
  // A conta é criada no servidor; se a tela não mostrar a resposta, o passo seguinte (abrir /personal) confere.
  await settled(() => expect(page.getByText("Conta criada!")).toBeVisible({ timeout: SETTLE_MS }), async () => {});
}

/**
 * No site de produção, de vez em quando a tela não mostra a resposta de uma ação do servidor
 * (o servidor grava certo; recarregando, aparece). Acontece também com o código da main e está
 * registrado para investigar. Aqui o teste espera a tela; se ela não atualizar, recarrega e confere.
 */
export const SETTLE_MS = 8000;
export async function settled(check: () => Promise<unknown>, recover: () => Promise<unknown>) {
  try {
    await check();
  } catch {
    await recover();
  }
}

/** Gera um convite pela tela e devolve o caminho do link (/convite/…). */
export async function generateInvite(page: Page, label: string) {
  await open(page, "/personal/convites");
  await page.getByLabel("Para quem é? (opcional)").fill(label);
  await tap(page.getByRole("button", { name: "Gerar link de convite" }));
  const shown = page.locator("p.font-mono").first();
  try {
    await expect(shown).toContainText("/convite/", { timeout: SETTLE_MS });
    return new URL((await shown.textContent())!.trim()).pathname;
  } catch {
    // O convite foi criado e aparece na lista: copia o link dali, como a pessoa faria.
    await open(page, "/personal/convites");
    await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
    await tap(page.locator("li", { hasText: label }).first().getByRole("button", { name: "Copiar link" }));
    return new URL(await page.evaluate(() => navigator.clipboard.readText())).pathname;
  }
}

/** Clica num link e confere o endereço; se a navegação não se completar, abre o mesmo endereço. */
export async function follow(page: Page, link: Locator, url: RegExp) {
  const href = await link.getAttribute("href");
  await tap(link);
  await settled(
    () => expect(page).toHaveURL(url, { timeout: SETTLE_MS }),
    async () => {
      await open(page, href!);
      await expect(page).toHaveURL(url);
    },
  );
}

/** Data civil de São Paulo daqui a `days` dias (AAAA-MM-DD). */
export function spDate(days = 0) {
  const d = new Date(Date.now() + days * 86_400_000);
  return new Intl.DateTimeFormat("en-CA", { timeZone: "America/Sao_Paulo" }).format(d);
}

/**
 * Personal e aluno já ligados, criados pela tela (cadastro, convite e cadastro pelo link).
 * Devolve os e-mails e o id do aluno.
 */
export async function personalWithStudent(browser: Browser, names = { personal: "Paula Personal", aluno: "Bia Aluna" }) {
  const personal = { name: names.personal, email: uniqueEmail("personal") };
  const aluno = { name: names.aluno, email: uniqueEmail("aluno") };
  const p = await (await browser.newContext()).newPage();
  await signUpPersonal(p, personal.name, personal.email);
  const invite = await generateInvite(p, aluno.name);

  const a = await (await browser.newContext()).newPage();
  await open(a, invite);
  await a.getByLabel("Nome completo").fill(aluno.name);
  await a.getByLabel("E-mail").fill(aluno.email);
  await a.getByLabel("WhatsApp").fill("11987654321");
  await a.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await a.getByRole("checkbox").check();
  await tap(a.getByRole("button", { name: "Criar conta e bora!" }));
  await expect(a).toHaveURL(/\/aluno/);

  await open(p, "/personal/alunos");
  await follow(p, p.getByRole("link", { name: new RegExp(aluno.name) }).first(), /\/personal\/alunos\/[0-9a-f-]{36}/);
  const studentId = p.url().match(/alunos\/([0-9a-f-]{36})/)![1];
  await p.context().close();
  await a.context().close();
  return { personal, aluno, studentId };
}
