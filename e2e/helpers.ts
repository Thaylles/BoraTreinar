import { expect, type Page } from "@playwright/test";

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
