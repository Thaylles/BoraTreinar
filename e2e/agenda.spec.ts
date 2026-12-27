import { expect, test } from "@playwright/test";
import { login, open, personalWithStudent, spDate, tap } from "./helpers";

/**
 * Agenda de aulas, do jeito que acontece na vida real:
 * Personal marca uma aula → aluno vê e pede troca de horário → Personal aceita → aluno vê o novo horário.
 */
test.describe.configure({ mode: "serial" });

let people: Awaited<ReturnType<typeof personalWithStudent>>;
const day = spDate(1); // amanhã

test("Personal marca uma aula única para o aluno", async ({ browser, page }) => {
  people = await personalWithStudent(browser);
  await login(page, people.personal.email);
  await expect(page).toHaveURL(/\/personal/);
  await open(page, `/personal/alunos/${people.studentId}`);
  await tap(page.getByRole("button", { name: /Aula única/ }));
  await page.getByLabel("Data").fill(day);
  await page.getByLabel("Horário").fill("07:00");
  await tap(page.getByRole("button", { name: "Agendar aula" }));
  await expect(page.getByRole("status").or(page.getByText(/agendad/i)).first()).toBeVisible();
});

test("aluno vê a aula e pede troca de horário", async ({ page }) => {
  await login(page, people.aluno.email);
  await expect(page).toHaveURL(/\/aluno/);
  await open(page, "/aluno/aulas");
  await expect(page.getByText("07:00").first()).toBeVisible();
  await tap(page.getByRole("button", { name: "Pedir troca" }).first());
  const dialog = page.getByRole("dialog", { name: "Pedir troca de aula" });
  await dialog.getByLabel("Horário").fill("08:00");
  await dialog.getByLabel(/Recado para o Personal/).fill("Tenho consulta às 7h");
  await tap(dialog.getByRole("button", { name: "Enviar pedido" }));
  await expect(dialog).toBeHidden();
});

test("Personal aceita a troca e o aluno vê o novo horário", async ({ page, browser }) => {
  await login(page, people.personal.email);
  await expect(page).toHaveURL(/\/personal/);
  await open(page, "/personal/agenda");
  await expect(page.getByText(/quer trocar a aula de/)).toBeVisible();
  await expect(page.getByText("Tenho consulta às 7h")).toBeVisible();
  await tap(page.getByRole("button", { name: "Aceitar e remarcar" }));
  await expect(page.getByText(/quer trocar a aula de/)).toBeHidden();

  const aluno = await (await browser.newContext()).newPage();
  await login(aluno, people.aluno.email);
  await expect(aluno).toHaveURL(/\/aluno/);
  await open(aluno, "/aluno/aulas");
  await expect(aluno.getByText("08:00").first()).toBeVisible();
});
