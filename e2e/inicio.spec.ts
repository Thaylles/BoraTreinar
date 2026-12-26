import { expect, test } from "@playwright/test";

test.describe("Página inicial e acesso", () => {
  test("mostra os dois caminhos e cada um leva ao cadastro certo", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("O Personal monta");
    await expect(page.getByText("O aluno usa de graça.")).toBeVisible();

    await page.getByRole("link", { name: /Sou Personal/ }).first().click();
    await expect(page).toHaveURL(/\/cadastro$/);

    await page.goto("/");
    await page.getByRole("link", { name: /Sou Aluno/ }).first().click();
    await expect(page).toHaveURL(/\/cadastro\?tipo=aluno$/);
  });

  test("área do aluno sem login manda para a tela de entrar", async ({ page }) => {
    await page.goto("/aluno");
    await expect(page).toHaveURL(/\/entrar/);
  });

  test("senha errada mostra um aviso amigável e não entra", async ({ page }) => {
    await page.goto("/entrar");
    await page.getByLabel("E-mail").fill("ninguem@e2e.boratreinar.test");
    await page.getByLabel("Senha", { exact: true }).fill("senha-errada-123");
    await page.getByRole("button", { name: "Entrar", exact: true }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    await expect(page).toHaveURL(/\/entrar/);
  });
});
