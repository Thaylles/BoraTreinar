import { expect, type Browser, type Page } from "@playwright/test";

/** E-mail único por execução, para os testes não esbarrarem em contas de execuções anteriores. */
export const uniqueEmail = (who: string) => `${who}.${Date.now()}.${Math.floor(Math.random() * 1e4)}@e2e.boratreinar.test`;

export const PASSWORD = "senha-forte-123";

export async function login(page: Page, email: string, password = PASSWORD) {
  await page.goto("/entrar");
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Senha", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Entrar", exact: true }).click();
}

/** Cadastro do Personal pela tela, como uma pessoa faria. */
export async function signUpPersonal(page: Page, name: string, email: string) {
  await page.goto("/cadastro");
  await page.getByLabel("Nome completo").fill(name);
  await page.getByLabel("E-mail").fill(email);
  await page.getByLabel("Data de nascimento").fill("1990-05-10");
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: /criar/i }).click();
  await expect(page.getByText("Conta criada!")).toBeVisible();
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
  await p.goto("/personal/convites");
  await p.getByRole("button", { name: "Gerar link de convite" }).click();
  const link = p.locator("p.font-mono").first();
  await expect(link).toContainText("/convite/");
  const invite = new URL((await link.textContent())!.trim()).pathname;

  const a = await (await browser.newContext()).newPage();
  await a.goto(invite);
  await a.getByLabel("Nome completo").fill(aluno.name);
  await a.getByLabel("E-mail").fill(aluno.email);
  await a.getByLabel("WhatsApp").fill("11987654321");
  await a.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await a.getByRole("checkbox").check();
  await a.getByRole("button", { name: "Criar conta e bora!" }).click();
  await expect(a).toHaveURL(/\/aluno/);

  await p.goto("/personal/alunos");
  await p.getByRole("link", { name: new RegExp(aluno.name) }).first().click();
  await expect(p).toHaveURL(/\/personal\/alunos\/[0-9a-f-]{36}/);
  const studentId = p.url().match(/alunos\/([0-9a-f-]{36})/)![1];
  await p.context().close();
  await a.context().close();
  return { personal, aluno, studentId };
}
