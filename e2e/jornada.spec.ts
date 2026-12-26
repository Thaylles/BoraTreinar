import { expect, test, type Browser, type Page } from "@playwright/test";
import { PASSWORD, login, signUpPersonal, uniqueEmail } from "./helpers";

/**
 * A jornada principal, do jeito que acontece na vida real:
 * Personal cria a conta → convida o aluno → aluno entra pelo link → Personal monta a ficha →
 * aluno treina e finaliza → o treino aparece no histórico do aluno e para o Personal.
 * Os passos dependem um do outro, então rodam em série.
 */
test.describe.configure({ mode: "serial" });

const personal = { name: "Carla Personal", email: uniqueEmail("personal") };
const aluno = { name: "Lucas Aluno", email: uniqueEmail("aluno") };
let inviteLink = "";
let studentId = "";

async function asPersonal(browser: Browser): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await login(page, personal.email);
  await expect(page).toHaveURL(/\/personal/);
  return page;
}

test("Personal cria a conta pela tela de cadastro", async ({ page }) => {
  await signUpPersonal(page, personal.name, personal.email);
  await page.goto("/personal");
  await expect(page.getByRole("heading", { name: /Fala, Carla/ })).toBeVisible();
});

test("Personal gera um link de convite", async ({ browser }) => {
  const page = await asPersonal(browser);
  await page.goto("/personal/convites");
  await page.getByLabel("Para quem é? (opcional)").fill("Lucas");
  await page.getByRole("button", { name: "Gerar link de convite" }).click();
  const link = page.locator("p.font-mono").first();
  await expect(link).toContainText("/convite/");
  inviteLink = new URL((await link.textContent())!.trim()).pathname;
});

test("aluno cria a conta pelo convite e já entra ligado ao Personal", async ({ page }) => {
  await page.goto(inviteLink);
  await expect(page.getByText(/Carla te chamou pra treinar/)).toBeVisible();
  await page.getByLabel("Nome completo").fill(aluno.name);
  await page.getByLabel("E-mail").fill(aluno.email);
  await page.getByLabel("WhatsApp").fill("11987654321");
  await page.getByLabel("Senha", { exact: true }).fill(PASSWORD);
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Criar conta e bora!" }).click();
  await expect(page).toHaveURL(/\/aluno/);
});

test("Personal vê o aluno e monta uma ficha para ele", async ({ browser }) => {
  const page = await asPersonal(browser);
  await page.goto("/personal/alunos");
  await page.getByRole("link", { name: new RegExp(aluno.name) }).first().click();
  await expect(page).toHaveURL(/\/personal\/alunos\/[0-9a-f-]{36}/);
  studentId = page.url().match(/alunos\/([0-9a-f-]{36})/)![1];

  await page.goto(`/personal/alunos/${studentId}/fichas/nova`);
  await page.getByLabel("Nome da ficha").fill("Treino A — Peito");
  await page.getByRole("button", { name: "Adicionar exercício" }).click();
  const picker = page.getByRole("dialog", { name: "Escolher exercício" });
  await picker.getByLabel("Buscar no catálogo").fill("Supino");
  await picker.getByRole("listitem").first().getByRole("button").click();
  if (await picker.isVisible()) await picker.getByRole("button", { name: "Fechar" }).click();
  await page.getByRole("button", { name: "Salvar ficha" }).click();
  await expect(page).not.toHaveURL(/\/nova$/);
  await expect(page.getByText("Treino A — Peito").first()).toBeVisible();
});

test("aluno registra o peso, treina, marca as séries e finaliza", async ({ page }) => {
  await login(page, aluno.email);
  await expect(page).toHaveURL(/\/aluno/);
  await page.getByRole("link", { name: /Treino A — Peito/ }).first().click();
  await expect(page).toHaveURL(/\/aluno\/treinar\//);

  // Pesagem vencida (conta nova): o app pede o peso antes de começar.
  await page.getByLabel("Peso (kg)").fill("72,5");
  await page.getByRole("button", { name: "Registrar peso" }).click();

  // Marca todas as séries como feitas (o descanso abre entre uma e outra: pula).
  const done = page.getByRole("button", { name: /^Série \d+ feita$/ });
  await expect(done.first()).toBeVisible();
  const total = await done.count();
  expect(total).toBeGreaterThan(0);
  for (let i = 0; i < total; i++) {
    await page.getByRole("textbox", { name: `Carga da série ${i + 1}`, exact: true }).fill("40");
    await page.getByRole("textbox", { name: `Repetições da série ${i + 1}`, exact: true }).fill("10");
    await done.nth(i).click();
    const skip = page.getByRole("button", { name: "Pular descanso" });
    if (await skip.isVisible()) await skip.click();
  }
  await expect(page.getByText(`${total}/${total} séries`)).toBeVisible();

  await page.getByRole("button", { name: "Finalizar treino" }).click();
  await expect(page.getByText("Treino salvo. Mandou bem!")).toBeVisible();
  await expect(page.getByText("Séries feitas")).toBeVisible();
  // Peso registrado no começo: o fim do treino mostra as calorias estimadas.
  await expect(page.getByText("kcal ativas")).toBeVisible();
  await expect(page.getByText("Estimativa pelo seu peso e pelo tempo de treino")).toBeVisible();
});

test("o treino aparece no histórico do aluno e para o Personal", async ({ page, browser }) => {
  await login(page, aluno.email);
  await expect(page).toHaveURL(/\/aluno/);
  await page.goto("/aluno/historico");
  await expect(page.getByText("Treino A — Peito").first()).toBeVisible();

  const coach = await asPersonal(browser);
  await coach.goto(`/personal/alunos/${studentId}`);
  const session = coach.locator('a[href^="/personal/treinos/"]').first();
  await expect(session).toBeVisible();
  await session.click();
  await expect(coach.getByText("Treino A — Peito").first()).toBeVisible();
});
