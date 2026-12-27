// Testes de unidade das funções puras. Rodar com: npm run test:unit
import { test } from "node:test";
import assert from "node:assert/strict";
import { formatPhoneBR, normalizePhoneBR } from "../phone.ts";
import { whatsappLink } from "../whatsapp.ts";
import { exportFileName, planCsv, repsLabel, restLabel } from "../plan-export.ts";
import { buildStudentReport, reportHtml, ruleSuggestions, sessionsLine, suggestionSets } from "../report.ts";
import { computeDashboard, periodFor, shiftPeriod, weightChange, type SummarySession } from "../stats.ts";
import { achievementStats, shortNumber } from "../achievements.ts";
import { brl, packageSummary, parseMoney, paymentStatus, pricePerClass } from "../finance.ts";
import { addDays, addMonths, mondayOf, monthGrid, upcomingOccurrences, weekdayOf } from "../schedule.ts";

test("normaliza telefone brasileiro com DDI 55", () => {
  assert.equal(normalizePhoneBR("(11) 99999-0000"), "5511999990000");
  assert.equal(normalizePhoneBR("11 3333-4444"), "551133334444");
  assert.equal(normalizePhoneBR("+55 21 98888-7777"), "5521988887777");
  assert.equal(normalizePhoneBR("0 11 99999 0000"), "5511999990000");
  assert.equal(normalizePhoneBR("5511999990000"), "5511999990000");
  assert.equal(normalizePhoneBR("12345"), null);
  assert.equal(normalizePhoneBR(""), null);
});

test("formata telefone para exibição", () => {
  assert.equal(formatPhoneBR("5511999990000"), "(11) 99999-0000");
});

test("link do WhatsApp abre a conversa com a mensagem correta", () => {
  const link = whatsappLink("(11) 99999-0000");
  assert.equal(
    link,
    "https://wa.me/5511999990000?text=Ol%C3%A1%2C%20tudo%20bem%3F%20Confirmado%20nosso%20treino%20hoje%3F",
  );
  assert.equal(decodeURIComponent(new URL(link!).searchParams.get("text")!), "Olá, tudo bem? Confirmado nosso treino hoje?");
  assert.equal(whatsappLink(null), null);
});

test("datas civis e dia da semana", () => {
  assert.equal(weekdayOf("2026-10-12"), 1); // segunda
  assert.equal(addDays("2026-10-31", 1), "2026-11-01");
});

test("ocorrências da agenda respeitam dia, vigência e cancelamentos", () => {
  const s = [
    { id: "a", weekday: 1, start_time: "07:00:00", duration_minutes: 60, starts_on: "2026-10-01", ends_on: null },
    { id: "b", weekday: 3, start_time: "18:30:00", duration_minutes: 45, starts_on: "2026-10-20", ends_on: null },
  ];
  const occ = upcomingOccurrences(s, [{ schedule_id: "a", on_date: "2026-10-12", reason: "Feriado" }], "2026-10-11", 14);
  assert.deepEqual(
    occ.map((o) => `${o.date} ${o.time} ${o.cancelled ? "X" : "ok"}`),
    ["2026-10-12 07:00 X", "2026-10-19 07:00 ok", "2026-10-21 18:30 ok"],
  );
  assert.equal(occ[0].reason, "Feriado");
  assert.equal(occ[0].rescheduled, false);
  const moved = upcomingOccurrences(
    s,
    [{ schedule_id: "a", on_date: "2026-10-12", reason: "Remarcada para 14/10 às 18:00", rescheduled_to: "c" }],
    "2026-10-11",
    7,
  );
  assert.equal(moved[0].cancelled && moved[0].rescheduled, true);
});

test("grade do calendário mensal começa na segunda e termina no domingo", () => {
  // Outubro/2026: dia 1 é quinta; dia 31 é sábado.
  assert.deepEqual(monthGrid("2026-10"), { start: "2026-09-28", days: 35 });
  // Fevereiro/2027: dia 1 é segunda; dia 28 é domingo.
  assert.deepEqual(monthGrid("2027-02"), { start: "2027-02-01", days: 28 });
  assert.equal(mondayOf("2026-10-11"), "2026-10-05");
  assert.equal(addMonths("2026-12", 1), "2027-01");
  assert.equal(addMonths("2026-01", -1), "2025-12");
});

test("aula única aparece só no seu dia; semanal repete o mês todo", () => {
  const schedules = [
    { id: "w", weekday: 1, start_time: "07:00", duration_minutes: 60, starts_on: "2026-10-01", ends_on: null },
    { id: "u", weekday: 3, start_time: "18:00", duration_minutes: 60, starts_on: "2026-10-14", ends_on: "2026-10-14" },
  ];
  const { start, days } = monthGrid("2026-10");
  const occ = upcomingOccurrences(schedules, [{ schedule_id: "w", on_date: "2026-10-19", reason: null }], start, days);
  assert.deepEqual(occ.filter((o) => o.schedule.id === "u").map((o) => o.date), ["2026-10-14"]);
  assert.deepEqual(occ.filter((o) => o.schedule.id === "w").map((o) => o.date), ["2026-10-05", "2026-10-12", "2026-10-19", "2026-10-26"]);
  assert.ok(occ.find((o) => o.date === "2026-10-19")?.cancelled);
});

const sess = (date: string, ex: [string, number, boolean?][], kind: "ficha" | "livre" = "ficha"): SummarySession => ({
  id: date,
  started_at: `${date}T10:00:00Z`,
  date,
  kind,
  duration: 3600,
  ex: ex.map(([e, max, pr]) => ({ e, max, vol: max * 30, sets: 3, reps: 30, pr: !!pr })),
});

test("períodos semanal e mensal com o anterior para comparar", () => {
  const w = periodFor("semana", "2026-10-11");
  assert.deepEqual([w.from, w.to, w.prevFrom, w.prevTo], ["2026-10-05", "2026-10-11", "2026-09-28", "2026-10-04"]);
  const m = periodFor("mes", "2026-03-15");
  assert.deepEqual([m.from, m.to, m.prevFrom, m.prevTo, m.label], ["2026-03-01", "2026-03-31", "2026-02-01", "2026-02-28", "Março de 2026"]);
  assert.equal(shiftPeriod(w, -1), "2026-09-28");
  assert.equal(shiftPeriod(m, 1), "2026-04-01");
});

test("dashboard: progressão, maiores aumentos, recordes, sequência e volume", () => {
  const sessions = [
    sess("2026-09-22", [["supino", 20], ["agach", 40], ["remada", 30]]),
    sess("2026-09-29", [["supino", 22], ["agach", 50]]),
    sess("2026-10-06", [["supino", 25, true], ["agach", 50], ["remada", 25]]),
    sess("2026-10-08", [["supino", 24], ["rosca", 10]], "livre"),
  ];
  const d = computeDashboard(sessions, periodFor("semana", "2026-10-08"), "2026-10-08");
  assert.equal(d.totals.sessions, 2);
  assert.equal(d.prevTotals.sessions, 1);
  assert.equal(d.totals.sets, 15);
  assert.equal(d.totals.volume, (25 + 50 + 25 + 24 + 10) * 30);
  const byId = Object.fromEntries(d.progress.map((p) => [p.id, p]));
  assert.equal(byId.supino.trend, "up");
  assert.equal(byId.supino.delta, 3); // 25 na semana × 22 da última vez
  assert.equal(byId.agach.trend, "same");
  assert.equal(byId.remada.trend, "down"); // 25 × 30 de duas semanas antes
  assert.equal(byId.rosca.trend, "new");
  assert.deepEqual(d.topGains.map((p) => p.id), ["supino"]);
  assert.deepEqual(d.prs, [{ id: "supino", load: 25, date: "2026-10-06" }]);
  assert.equal(d.streakWeeks, 3);
  assert.equal(d.bestVolume?.date, "2026-10-06");
  assert.equal(d.bestVolume?.allTime, true);
  assert.equal(d.weeks.length, 8);
  assert.deepEqual(d.weeks.at(-1), { week: "2026-10-05", sessions: 2, volume: 134 * 30 });
});

test("semana em andamento sem treino não zera a sequência; semana vazia no meio zera", () => {
  const sessions = [sess("2026-09-21", [["a", 10]]), sess("2026-09-28", [["a", 10]])];
  assert.equal(computeDashboard(sessions, periodFor("semana", "2026-10-06"), "2026-10-06").streakWeeks, 2);
  assert.equal(computeDashboard(sessions, periodFor("semana", "2026-10-13"), "2026-10-13").streakWeeks, 0);
});

test("variação de peso usa a primeira e a última pesagem do período", () => {
  const p = periodFor("mes", "2026-10-01");
  const ws = [
    { measured_on: "2026-09-30", weight_kg: 90 },
    { measured_on: "2026-10-02", weight_kg: 80 },
    { measured_on: "2026-10-20", weight_kg: 78.6 },
  ];
  assert.deepEqual(weightChange(ws, p), { first: 80, last: 78.6, delta: -1.4, count: 2 });
  assert.equal(weightChange(ws, periodFor("mes", "2026-08-01")), null);
});

test("relatório do aluno: fichas e livres, tendência de carga e peso só com permissão", () => {
  const sessions: SummarySession[] = [
    { ...sess("2026-09-29", [["sup", 20], ["agc", 50], ["rem", 30]]), plan: "Treino A" },
    { ...sess("2026-10-05", [["sup", 22, true], ["agc", 50], ["rem", 25]]), plan: "Treino A" },
    { ...sess("2026-10-07", [["sup", 22]]), plan: "Treino B" },
    { ...sess("2026-10-09", [["ros", 10]], "livre"), plan: null },
  ];
  const base = {
    id: "s1",
    name: "Ana <Souza>",
    sessions,
    names: { sup: "Supino", agc: "Agachamento", rem: "Remada", ros: "Rosca" },
    period: periodFor("semana", "2026-10-11"),
    today: "2026-10-11",
  };
  const weights = [
    { measured_on: "2026-10-05", weight_kg: 70 },
    { measured_on: "2026-10-11", weight_kg: 71.2 },
  ];
  const r = buildStudentReport({ ...base, weights });
  assert.equal(r.sessions, 3);
  assert.deepEqual(r.plans, [{ name: "Treino A", count: 1 }, { name: "Treino B", count: 1 }]);
  assert.equal(r.free, 1);
  assert.equal(sessionsLine(r), "3 treinos: Treino A, Treino B, treino livre");
  const t = Object.fromEntries(r.exercises.map((e) => [e.name, e.trend]));
  assert.deepEqual(t, { Supino: "up", Agachamento: "same", Remada: "down", Rosca: "new" });
  assert.deepEqual(r.weight, { visible: true, change: { first: 70, last: 71.2, delta: 1.2 } });

  const hidden = buildStudentReport({ ...base, weights: null });
  assert.deepEqual(hidden.weight, { visible: false });

  const sug = ruleSuggestions(r);
  assert.ok(sug.length >= 3 && sug.length <= 6);
  assert.ok(sug.some((x) => x.includes("estagnada em Agachamento")));
  assert.ok(sug.some((x) => x.includes("caiu em Remada")));

  const html = reportHtml({ week_start: "2026-10-05", week_end: "2026-10-11", students: [{ ...r, suggestions: sug }], ai: false }, {
    personalName: "Dora Lima",
    reportUrl: "https://x/personal/relatorios/1",
  });
  assert.ok(html.includes("Ana &lt;Souza&gt;"), "escapa o nome do aluno");
  assert.ok(html.includes("05/10 a 11/10"));
  assert.ok(html.includes("diminuiu"));
  assert.ok(!buildStudentReport({ ...base, weights: null }).weight.visible && !reportHtml(
    { week_start: "2026-10-05", week_end: "2026-10-11", students: [hidden], ai: false },
    { personalName: "Dora", reportUrl: "https://x" },
  ).includes("Peso:"), "sem permissão o peso não aparece no e-mail");
});

test("semana em detalhe: exercícios pulados, séries não feitas, cardio e meta", async () => {
  const { weekDetail, ruleSuggestions: rules, ruleMotivation, reportHtml: html } = await import("../report.ts");
  const { goalProgress, cardioSetLine, goalLabel } = await import("../cardio.ts");
  const cardioWeek = {
    week_start: "2026-10-12", minutes: 45, km: 4.5, intense_minutes: 30, days: 1,
    goal: { kind: "minutos" as const, target: 90, min_speed_kmh: null, min_level: null, by_personal: true },
  };
  assert.deepEqual(goalProgress(cardioWeek), { value: 45, target: 90, unit: "min", pct: 50, done: false });
  assert.equal(cardioSetLine({ minutes: 30, km: 4.5, speed: 9, incline: 1, level: null }), "30 min · 4,5 km · 9 km/h · inclinação 1%");
  assert.equal(goalLabel({ kind: "intenso", target: 60, min_speed_kmh: 8.5, min_level: 6 }), "60 min em ritmo forte por semana (≥ 8,5 km/h ou nível ≥ 6)");
  const set = (session_id: string, equipment_id: string, done: boolean, extra = {}) => ({
    session_id, equipment_id, done, reps: 10, duration_min: null, distance_km: null, speed_kmh: null, incline_pct: null, level: null, ...extra,
  });
  const d = weekDetail({
    sessions: [
      { id: "w1", date: "2026-10-13", plan_id: "p1", plan_name: "Treino A", duration_seconds: 3600, effort: 4, pain: true, feedback: "Joelho incomodou" },
      { id: "w2", date: "2026-10-15", plan_id: null, plan_name: null, duration_seconds: 1800, effort: 3, pain: false, feedback: null },
    ],
    sets: [
      set("w1", "sup", true), set("w1", "sup", false), set("w1", "sup", true),
      set("w1", "est", true, { reps: 30, duration_min: 30, distance_km: 4.5, speed_kmh: 9 }),
      set("w2", "bic", true, { reps: 15, duration_min: 15, level: 6 }),
      set("w2", "ros", false), set("w2", "ros", false),
    ],
    planItems: { p1: ["sup", "agc", "est"] },
    equipment: {
      sup: { name: "Supino", cardio: false }, agc: { name: "Agachamento", cardio: false }, ros: { name: "Rosca", cardio: false },
      est: { name: "Esteira", cardio: true }, bic: { name: "Bicicleta", cardio: true },
    },
    cardioWeek,
    weeklyGoal: 3,
    lastWorkout: "2026-10-15",
    achievements: [{ emoji: "✅", title: "Tá pago!" }],
  });
  assert.equal(d.days, 2);
  assert.equal(d.minutes, 90);
  // Agachamento trocado pelo Leg press (aparelho ocupado): não conta como pulado.
  const swapped = weekDetail({
    sessions: [{ id: "w1", date: "2026-10-13", plan_id: "p1", plan_name: "Treino A", duration_seconds: 600, effort: null, pain: false, feedback: null }],
    sets: [set("w1", "leg", true, { replaced_equipment_id: "agc" })],
    planItems: { p1: ["agc"] },
    equipment: { agc: { name: "Agachamento", cardio: false }, leg: { name: "Leg press", cardio: false } },
    cardioWeek: null, weeklyGoal: null, lastWorkout: null, achievements: [],
  });
  assert.deepEqual(swapped.missed, []);
  assert.deepEqual(
    d.missed.map((m) => [m.name, m.kind, m.count, m.total ?? null]),
    [["Agachamento", "pulado", 1, null], ["Rosca", "pulado", 1, null], ["Supino", "incompleto", 1, 3]],
  );
  assert.deepEqual(d.cardio.items.map((i) => i.line), ["30 min · 4,5 km · 9 km/h", "15 min · nível 6"]);
  assert.equal(d.cardio.goal?.pct, 50);
  assert.deepEqual(d.effort, { avg: 3.5, rated: 2, pain: 1, feedback: ["Joelho incomodou"] });

  const r = buildStudentReport({
    id: "s9", name: "Duda Lima", sessions: [], names: {}, period: periodFor("semana", "2026-10-18"), today: "2026-10-18", weights: null,
  });
  const s = { ...r, sessions: 2, detail: d };
  const sug = rules(s);
  assert.ok(sug.length <= 6);
  assert.ok(sug.some((x) => x.startsWith("Treinou 2 de 3 dias")));
  assert.ok(sug.some((x) => x.includes("Deixou de fazer Agachamento e Rosca")));
  assert.ok(sug.some((x) => x.startsWith("Cardio abaixo da meta: 45 min de 90 min")));
  assert.ok(sug.some((x) => x.startsWith("Relatou dor em 1 treino")));
  assert.ok(ruleMotivation(s).includes("Duda"));
  const out = html({ week_start: "2026-10-12", week_end: "2026-10-18", students: [{ ...s, suggestions: sug, motivation: ruleMotivation(s) }], ai: false }, {
    personalName: "Dora", reportUrl: "https://x",
  });
  for (const t of ["Deixou de fazer", "Agachamento — não fez", "1 de 3 séries não feitas", "Cardio: fez (45 min", "45 min de 90 min", "Esteira: 30 min", "Mensagem de motivação", "Tá pago!", "Relatou dor"])
    assert.ok(out.includes(t), `e-mail com "${t}"`);
  const none = html({ week_start: "2026-10-12", week_end: "2026-10-18", students: [{ ...s, detail: { ...d, cardio: { ...d.cardio, minutes: 0, items: [], goal: null } } }], ai: false }, {
    personalName: "Dora", reportUrl: "https://x",
  });
  assert.ok(none.includes("Cardio: não fez nesta semana"));
});

test("sugestões por regras para quem não treinou", () => {
  const r = buildStudentReport({
    id: "s2", name: "Bia", sessions: [], names: {}, period: periodFor("semana", "2026-10-11"), today: "2026-10-11", weights: null,
  });
  const sug = ruleSuggestions(r);
  assert.equal(sug.length, 2);
  assert.ok(sug[0].startsWith("Não treinou"));
});

test("exportação da ficha em CSV: uma linha por série e colunas para anotar", () => {
  const plan = {
    name: "Treino A",
    goal: "Força",
    notes: null,
    validUntil: "2026-12-31",
    studentName: "Ana Souza",
    creatorName: "Dora",
    items: [
      { name: "Supino; reto", group: "Peito", sets: 3, repsMin: 8, repsMax: 10, load: 40, bodyweight: false, rest: 90, notes: 'Desça "devagar"' },
      { name: "Prancha", group: "Abdômen", sets: 2, repsMin: 30, repsMax: 30, load: null, bodyweight: true, rest: 30, notes: null },
    ],
  };
  const csv = planCsv(plan, 2);
  assert.ok(csv.startsWith("﻿"), "BOM para o Excel");
  const lines = csv.trim().split("\r\n");
  const header = lines.findIndex((l) => l.startsWith("Ordem;"));
  assert.equal(lines.length - header - 1, 5, "3 + 2 séries");
  assert.ok(lines[header].endsWith("Dia 2 carga (kg);Dia 2 reps;Dia 2 feito"));
  assert.ok(lines[header + 1].startsWith('1;"Supino; reto";Peito;1/3;8–10;40 kg;1min30;"Desça ""devagar""";'));
  assert.ok(lines.at(-1)!.startsWith("2;Prancha;Abdômen;2/2;30;peso corporal;30s;;"));
  assert.ok(lines.includes("Validade;31/12/2026"));
  assert.equal(exportFileName(plan), "treino-a-ana-souza");
  assert.equal(repsLabel(12, 12), "12");
  assert.equal(restLabel(120), "2min");
});

test("relatório compara regras e IAs com rótulo de cada fonte", () => {
  const base = buildStudentReport({
    id: "s3", name: "Caio", sessions: [], names: {}, period: periodFor("semana", "2026-10-11"), today: "2026-10-11", weights: null,
  });
  const s = {
    ...base,
    suggestions: ruleSuggestions(base),
    aiSuggestions: [
      { source: "gemini" as const, items: ["Combine 2 treinos curtos na semana."] },
      { source: "claude" as const, items: [] },
    ],
  };
  assert.deepEqual(suggestionSets(s).map((x) => x.source), ["regras", "gemini"], "IA sem sugestão não aparece");
  assert.deepEqual(suggestionSets(base).map((x) => x.source), [], "relatório antigo sem sugestões");
  const html = reportHtml(
    { week_start: "2026-10-05", week_end: "2026-10-11", students: [s], ai: true, aiStatus: [{ source: "gemini", ok: true }] },
    { personalName: "Dora", reportUrl: "https://x" },
  );
  assert.ok(html.includes("Sugestões · Regras (sem IA)"));
  assert.ok(html.includes("Sugestões · Gemini (IA do Google)"));
  assert.ok(html.includes("Fase de testes"));
});

test("progressão de carga: sugere subir quando bateu tudo", async () => {
  const { suggestProgression, loadStep } = await import("../progression.ts");
  const sets = (n: number, load: number, reps: number) => Array.from({ length: n }, () => ({ load, reps }));
  assert.deepEqual(suggestProgression({ lastSets: sets(3, 40, 12), targetSets: 3, repsMin: 10, repsMax: 12 }), { from: 40, to: 42.5, step: 2.5 });
  assert.deepEqual(suggestProgression({ lastSets: sets(4, 8, 15), targetSets: 3, repsMin: 15, repsMax: null }), { from: 8, to: 9, step: 1 });
  // Faltou repetição, faltou série, cardio ou sem histórico: não sugere.
  assert.equal(suggestProgression({ lastSets: [...sets(2, 40, 12), { load: 40, reps: 9 }], targetSets: 3, repsMin: 10, repsMax: 12 }), null);
  assert.equal(suggestProgression({ lastSets: sets(2, 40, 12), targetSets: 3, repsMin: 10, repsMax: 12 }), null);
  assert.equal(suggestProgression({ lastSets: sets(3, 40, 12), targetSets: 3, repsMin: 10, repsMax: 12, cardio: true }), null);
  assert.equal(suggestProgression({ lastSets: null, targetSets: 3, repsMin: 10, repsMax: 12 }), null);
  assert.equal(suggestProgression({ lastSets: sets(3, 0, 20), targetSets: 3, repsMin: 10, repsMax: 12 }), null);
  // Sem faixa na ficha: referência de 12 repetições.
  assert.equal(suggestProgression({ lastSets: sets(3, 50, 10), targetSets: 3, repsMin: null, repsMax: null }), null);
  assert.equal(loadStep(120), 5);
});

test("bi-set e tri-set agrupam com os exercícios seguintes", async () => {
  const { groupedWithNext } = await import("../plans.ts");
  assert.deepEqual(groupedWithNext(["biset", null, null]), [1, 0, 0]);
  assert.deepEqual(groupedWithNext(["triset", null, null, "dropset"]), [2, 1, 0, 0]);
  assert.deepEqual(groupedWithNext([null, "biset"]), [0, 0]);
  assert.deepEqual(groupedWithNext(["triset", null]), [1, 0]);
});

test("financeiro: valor por aula, moeda e status", () => {
  assert.equal(pricePerClass({ kind: "por_aula", price: 50, classes_per_week: null }), 50);
  // 2x por semana = 52/12 × 2 ≈ 8,67 aulas no mês → R$ 350 ÷ 8,67 ≈ R$ 40,38
  assert.equal(Math.round(pricePerClass({ kind: "mensal", price: 350, classes_per_week: 2 }) * 100) / 100, 40.38);
  assert.equal(brl(1234.5), "R$ 1.234,50");
  assert.equal(packageSummary({ kind: "mensal", price: 200, classes_per_week: 1 }), "1x por semana · R$ 200,00/mês");
  assert.equal(parseMoney("1.200,50"), 1200.5);
  assert.equal(parseMoney("350"), 350);
  assert.equal(parseMoney("R$ 49,9"), 49.9);
  assert.equal(parseMoney("abc"), null);
  const p = { paid_at: null, due_on: "2026-10-10", amount: 200 };
  assert.equal(paymentStatus(p, "2026-10-09"), "pendente");
  assert.equal(paymentStatus(p, "2026-10-10"), "hoje");
  assert.equal(paymentStatus(p, "2026-10-11"), "atrasado");
  assert.equal(paymentStatus({ ...p, paid_at: "2026-10-09T10:00:00Z" }, "2026-10-11"), "pago");
});

test("conquistas: resumo, pontos e números curtos", () => {
  const base = { emoji: "🏆", category: "X", hidden: false, progress: 1, threshold: 1, sort: 1, title: "t", description: "d" };
  const rows = [
    { ...base, code: "a", tier: "bronze" as const, unlocked_at: "2026-10-01T10:00:00Z" },
    { ...base, code: "b", tier: "ouro" as const, unlocked_at: "2026-10-02T10:00:00Z" },
    { ...base, code: "c", tier: "platina" as const, unlocked_at: null, hidden: true, title: null, description: null },
  ];
  const s = achievementStats(rows);
  assert.equal(s.unlocked, 2);
  assert.equal(s.points, 105);
  assert.equal(s.hiddenLeft, 1);
  assert.equal(s.byTier.find((t) => t.tier === "ouro")?.got, 1);
  assert.equal(shortNumber(12500), "12,5 mil");
  assert.equal(shortNumber(1_000_000), "1 mi");
  assert.equal(shortNumber(250), "250");
});

test("séries de aquecimento", async () => {
  const { warmupSets, guessBar } = await import("../plates.ts");
  assert.deepEqual(warmupSets(30, 20), [{ load: 20, reps: 10 }], "abaixo de 40 kg: 1 série, nunca menos que a barra");
  assert.deepEqual(warmupSets(80, 20), [{ load: 40, reps: 8 }, { load: 60, reps: 4 }], "a partir de 40 kg: 2 séries");
  assert.deepEqual(warmupSets(41, 0), [{ load: 20, reps: 8 }, { load: 30, reps: 4 }]);
  assert.deepEqual(warmupSets(8), [{ load: 4, reps: 10 }], "halter leve arredonda de 1 em 1 kg");
  assert.deepEqual(warmupSets(20, 20), [], "carga igual à barra não tem aquecimento");
  assert.deepEqual(warmupSets(0), []);
  assert.equal(guessBar("Supino reto com barra"), 20);
  assert.equal(guessBar("Barra fixa"), 0);
  assert.equal(guessBar("Leg press 45°"), 0);
});

test("anamnese: alertas por grupo muscular e levantamento", async () => {
  const { cautionsFor, healthSurvey, needsClearance } = await import("../health.ts");
  const base = {
    parq_yes: [], pain_regions: [], injury_regions: [], mobility_regions: [], muscle_pain: [], surgeries: [], conditions: [],
    medications: [], goals: [], activity_level: null, experience: null, sleep: null, smoker: null, notes: null,
  };
  const a = { ...base, pain_regions: ["joelho"], mobility_regions: ["ombro"], muscle_pain: ["posterior"], surgeries: ["joelho"], goals: ["hipertrofia"], activity_level: "ativo" };
  const c = cautionsFor(a);
  assert.deepEqual(c.quadriceps, ["dor: joelho", "cirurgia: joelho"]);
  assert.deepEqual(c.posterior, ["dor: joelho", "cirurgia: joelho", "dor muscular"]);
  assert.deepEqual(c.peito, ["mobilidade limitada: ombro"]);
  assert.equal(c.biceps, undefined);
  assert.deepEqual(cautionsFor(null), {});
  assert.ok(!needsClearance(a) && needsClearance({ parq_yes: ["tontura"] }));

  const s = healthSurvey([a, { ...base, parq_yes: ["tontura"], pain_regions: ["joelho", "lombar"], goals: ["hipertrofia", "saude"], smoker: true }]);
  assert.equal(s.total, 2);
  assert.equal(s.risk, 1);
  assert.equal(s.smokers, 1);
  assert.deepEqual(s.multi.find((q) => q.key === "pain_regions")!.counts.map((x) => [x.label, x.n]), [["Joelho", 2], ["Lombar", 1]]);
  assert.deepEqual(s.multi.find((q) => q.key === "goals")!.counts[0], { value: "hipertrofia", label: "Ganho de massa (hipertrofia)", n: 2 });
  assert.deepEqual(s.single.find((q) => q.key === "activity_level")!.counts, [{ value: "ativo", label: "3–4× por semana", n: 1 }]);
});

test("aparelho ocupado: candidatos do mesmo grupo e leitura da resposta da IA", async () => {
  const { rankAlternatives, parseSwap } = await import("../swaps.ts");
  const cat = [
    { id: "lp", name: "Leg press 45°", muscle_group: "quadriceps" },
    { id: "lph", name: "Leg press horizontal", muscle_group: "quadriceps" },
    { id: "hack", name: "Agachamento hack", muscle_group: "quadriceps" },
    { id: "ext", name: "Cadeira extensora", muscle_group: "quadriceps" },
    { id: "sup", name: "Supino reto com barra", muscle_group: "peito" },
  ];
  const lp = cat[0];
  assert.deepEqual(rankAlternatives(lp, cat).map((c) => c.id), ["lph", "hack", "ext"], "nome parecido primeiro, só o mesmo grupo");
  assert.deepEqual(rankAlternatives(lp, cat, { known: new Set(["ext"]) }).map((c) => c.id), ["ext", "lph", "hack"], "o que o aluno já fez vem antes");
  assert.deepEqual(rankAlternatives(lp, cat, { exclude: new Set(["lph"]), limit: 1 }).map((c) => c.id), ["hack"], "tira os que já estão no treino");
  assert.deepEqual(parseSwap({ ids: ["hack", "x", "hack", "ext", "lph"], motivo: "Mesmo padrão" }, ["hack", "ext", "lph"]), { ids: ["hack", "ext"], reason: "Mesmo padrão" });
  assert.deepEqual(parseSwap(null, ["a"]), { ids: [], reason: null });
});

test("Pix: chave, CRC e BR Code no padrão do Banco Central", async () => {
  const { crc16, pixPayload, normalizePixKey, formatPixKey } = await import("../pix.ts");
  assert.equal(crc16("123456789"), "29B1");
  // Exemplo do manual do BR Code (Bacen).
  assert.equal(
    pixPayload({ key: "123e4567-e12b-12d1-a456-426655440000", name: "Fulano de Tal", city: "BRASILIA" }),
    "00020126580014br.gov.bcb.pix0136123e4567-e12b-12d1-a456-4266554400005204000053039865802BR5913Fulano de Tal6008BRASILIA62070503***63041D3D",
  );
  const code = pixPayload({ key: "paula@pix.com", name: "Paula Ünder Pereira da Silva Souza", city: "São José dos Campos", amount: 350, description: "Aulas de outubro" });
  assert.ok(code.includes("5406350.00"));
  assert.ok(code.includes("5925Paula Under Pereira da Si"));
  assert.ok(code.includes("6015Sao Jose dos Ca"));
  assert.ok(code.includes("0216Aulas de outubro"));
  assert.equal(code.slice(-4), (await import("../pix.ts")).crc16(code.slice(0, -4)));
  assert.deepEqual(normalizePixKey("cpf", "529.982.247-25"), { key: "52998224725" });
  assert.ok("error" in normalizePixKey("cpf", "111.111.111-11"));
  assert.deepEqual(normalizePixKey("cnpj", "11.222.333/0001-81"), { key: "11222333000181" });
  assert.deepEqual(normalizePixKey("telefone", "(11) 98888-7777"), { key: "+5511988887777" });
  assert.deepEqual(normalizePixKey("telefone", "+55 11 98888-7777"), { key: "+5511988887777" });
  assert.deepEqual(normalizePixKey("email", " Paula@Pix.com "), { key: "paula@pix.com" });
  assert.ok("error" in normalizePixKey("aleatoria", "abc"));
  assert.equal(formatPixKey("telefone", "+5511988887777"), "(11) 98888-7777");
  assert.equal(formatPixKey("cpf", "52998224725"), "529.982.247-25");
});

test("cidades do RS e idade", async () => {
  const { RS_CITIES } = await import("../cities-rs.ts");
  const { cityName, searchCities, citiesLabel, isCity } = await import("../cities.ts");
  const { ageOn, birthDateError } = await import("../age.ts");
  assert.equal(RS_CITIES.length, 497);
  assert.equal(cityName(4314902), "Porto Alegre");
  assert.ok(!isCity(3550308));
  assert.deepEqual(searchCities("caxias").map((c) => c.name), ["Caxias do Sul"]);
  assert.equal(searchCities("sao leo")[0].name, "São Leopoldo");
  assert.equal(searchCities("PELOTAS")[0].code, 4314407);
  assert.ok(searchCities("santa").length === 8);
  assert.equal(citiesLabel([4314902, 4304606]), "Porto Alegre e Canoas");
  assert.equal(citiesLabel([4314902, 4304606, 4305108, 4314407]), "Porto Alegre, Canoas, Caxias do Sul e mais 1");
  assert.equal(ageOn("1990-10-21", "2026-10-20"), 35);
  assert.equal(ageOn("1990-10-20", "2026-10-20"), 36);
  assert.equal(birthDateError("1990-10-20", "2026-10-20"), null);
  assert.ok(birthDateError("2015-01-01", "2026-10-20"));
  assert.ok(birthDateError("abc", "2026-10-20"));
});

test("execuções: todo exercício do catálogo padrão tem correspondência no banco público", async () => {
  const { publicDbMatch, mediaKey, videoPrompt, PUBLIC_DB_MATCH } = await import("../exercise-media.ts");
  const catalog = [
    "Crossover", "Crucifixo inclinado com halteres", "Crucifixo reto com halteres", "Flexão de braço", "Peck deck (voador)",
    "Supino declinado com barra", "Supino inclinado com barra", "Supino inclinado com halteres", "Supino inclinado no Smith",
    "Supino máquina", "Supino reto com barra", "Supino reto com halteres", "Barra fixa", "Levantamento terra",
    "Low row pegada neutra", "Pulldown na polia", "Puxada com triângulo", "Puxada frontal", "Puxada supinada",
    "Remada articulada pronada", "Remada baixa", "Remada cavalinho", "Remada curvada com barra",
    "Remada unilateral com halter (serrote)", "Crucifixo inverso (voador inverso)", "Desenvolvimento com barra",
    "Desenvolvimento com halteres", "Desenvolvimento máquina", "Elevação frontal", "Elevação lateral",
    "Encolhimento com halteres", "Face pull", "Remada alta", "Rosca alternada com halteres", "Rosca concentrada",
    "Rosca direta com barra", "Rosca martelo", "Rosca na polia", "Rosca Scott", "Mergulho nas paralelas", "Tríceps coice",
    "Tríceps corda", "Tríceps francês", "Tríceps pulley", "Tríceps testa", "Rosca de punho", "Afundo com halteres",
    "Agachamento búlgaro", "Agachamento hack", "Agachamento livre", "Agachamento no smith", "Cadeira extensora",
    "Leg press 45°", "Cadeira flexora", "Mesa flexora", "Stiff", "Cadeira abdutora", "Elevação pélvica",
    "Glúteo na polia (coice)", "Agachamento sumô com halter", "Cadeira adutora", "Panturrilha em pé",
    "Panturrilha no leg press", "Panturrilha sentado", "Abdominal (crunch)", "Abdominal infra (elevação de pernas)",
    "Abdominal na polia", "Abdominal oblíquo", "Prancha", "Bicicleta ergométrica", "Elíptico", "Esteira",
    "Flexão de joelhos em pé na máquina", "Serrote na máquina (low row)",
  ];
  assert.deepEqual(catalog.filter((n) => !publicDbMatch(n)), []);
  assert.equal(Object.keys(PUBLIC_DB_MATCH).length, catalog.length);
  assert.equal(mediaKey("  Tríceps   Francês "), "triceps frances");
  const prompt = videoPrompt({ name: "Rosca martelo", group: "Bíceps", description: "Cotovelos fixos." });
  assert.ok(prompt.includes("Rosca martelo") && prompt.includes("Cotovelos fixos.") && prompt.includes("No text"));
});

test("fotos com IA: situação da foto e pedido para a IA", async () => {
  const { STYLE_REFERENCES, catalogImagePrompt, photoStatus } = await import("../exercise-media.ts");
  const { existsSync } = await import("node:fs");
  for (const ref of STYLE_REFERENCES) assert.ok(existsSync(`public${ref}`), `referência existe: ${ref}`);
  assert.equal(photoStatus({ image_url: null, image_path: null, image_credit: null }), "sem");
  assert.equal(photoStatus({ image_url: "/catalogo/fotos/70-x.webp", image_path: null, image_credit: "Free Exercise DB (domínio público)" }), "fora");
  assert.equal(photoStatus({ image_url: "/catalogo/fotos/51-mesa-flexora-v2.webp", image_path: null, image_credit: null }), "fora");
  assert.equal(photoStatus({ image_url: "/catalogo/fotos/49-afundo-com-halteres.webp", image_path: null, image_credit: null }), "ok");
  assert.equal(photoStatus({ image_url: null, image_path: "admin/ia-1.webp", image_credit: null }), "ok");
  const p = catalogImagePrompt({ name: "RDL", group: "Glúteos", description: null, hint: "Romanian deadlift com barra" });
  assert.ok(p.includes('"RDL"') && p.includes("Romanian deadlift com barra") && p.includes("No text") && !p.includes("Execution notes"));
});

test("início: aula acontecendo agora e próxima ficha sugerida", async () => {
  const { classInProgress, classEnd, nextPlan } = await import("../schedule.ts");
  const s = { id: "s", weekday: 4, start_time: "18:00:00", duration_minutes: 60, starts_on: "2026-10-01", ends_on: null };
  const occ = [{ date: "2026-10-22", time: "18:00", schedule: s, cancelled: false, reason: null, rescheduled: false }];
  assert.equal(classInProgress(occ, "2026-10-22", "17:29"), undefined);
  assert.ok(classInProgress(occ, "2026-10-22", "17:30"), "30 min antes já aparece");
  assert.ok(classInProgress(occ, "2026-10-22", "18:59"));
  assert.equal(classInProgress(occ, "2026-10-22", "19:00"), undefined, "depois do fim some");
  assert.equal(classInProgress(occ, "2026-10-23", "18:10"), undefined, "outro dia não");
  assert.equal(classInProgress([{ ...occ[0], cancelled: true }], "2026-10-22", "18:10"), undefined, "cancelada não");
  assert.equal(classEnd(occ[0]), "19:00");
  const plans = [{ id: "a" }, { id: "b" }, { id: "c" }];
  assert.equal(nextPlan(plans, new Map([["a", "2026-10-20"], ["b", "2026-10-18"], ["c", "2026-10-21"]]))?.id, "b");
  assert.equal(nextPlan(plans, new Map([["a", "2026-10-20"]]))?.id, "b", "nunca treinada vem primeiro");
  assert.equal(nextPlan([], new Map()), undefined);
});

test("treino: duração do cardio e treino esquecido", async () => {
  const { parseBackdate, backdateDays, sessionWindow, cardioOnlyMinutes } = await import("../session-window.ts");
  // Treino esquecido
  assert.deepEqual(parseBackdate("2026-10-20T18:30", "60", "2026-10-24", "10:00"), { date: "2026-10-20", time: "18:30", minutes: 60 });
  assert.ok(parseBackdate("2026-10-17T07:00", "45", "2026-10-24", "10:00"), "7 dias atrás vale");
  assert.equal(parseBackdate("2026-10-16T07:00", "45", "2026-10-24", "10:00"), null, "8 dias atrás não");
  assert.equal(parseBackdate("2026-10-25T07:00", "45", "2026-10-24", "10:00"), null, "amanhã não");
  assert.equal(parseBackdate("2026-10-24T11:00", "45", "2026-10-24", "10:00"), null, "hoje mais tarde não");
  assert.equal(parseBackdate("2026-10-24T09:00", "2", "2026-10-24", "10:00"), null, "duração mínima");
  assert.equal(parseBackdate("2026-10-24T25:00", "60", "2026-10-24", "10:00"), null);
  assert.equal(parseBackdate(undefined, undefined, "2026-10-24", "10:00"), null);
  assert.deepEqual(backdateDays("2026-10-02"), ["2026-10-02", "2026-10-01", "2026-09-30", "2026-09-29", "2026-09-28", "2026-09-27", "2026-09-26", "2026-09-25"]);
  // Só cardio
  assert.equal(cardioOnlyMinutes([{ cardio: true, done: true, minutes: 20 }, { cardio: true, done: true, minutes: 10 }]), 30);
  assert.equal(cardioOnlyMinutes([{ cardio: true, done: true, minutes: 20 }, { cardio: false, done: true, minutes: 0 }]), null, "com musculação vale o relógio");
  assert.equal(cardioOnlyMinutes([{ cardio: true, done: false, minutes: 20 }]), null);
  assert.equal(cardioOnlyMinutes([{ cardio: true, done: true, minutes: 30 }, { cardio: false, done: false, minutes: 0 }]), 30, "musculação não feita não conta");
  const now = "2026-10-24T12:00:00.000Z";
  assert.deepEqual(sessionWindow({ startedAt: "2026-10-24T11:58:00.000Z", now, cardioOnlyMinutes: 30 }), {
    started_at: "2026-10-24T11:30:00.000Z",
    finished_at: now,
  });
  assert.deepEqual(sessionWindow({ startedAt: "2026-10-24T11:00:00.000Z", now, cardioOnlyMinutes: null }), { started_at: "2026-10-24T11:00:00.000Z", finished_at: now });
  assert.deepEqual(sessionWindow({ startedAt: "x", now, cardioOnlyMinutes: null, backdate: { startedAt: "2026-10-20T21:00:00.000Z", minutes: 50 } }), {
    started_at: "2026-10-20T21:00:00.000Z",
    finished_at: "2026-10-20T21:50:00.000Z",
  });
  assert.equal(sessionWindow({ startedAt: "x", now, cardioOnlyMinutes: 25, backdate: { startedAt: "2026-10-20T21:00:00.000Z", minutes: 50 } }).finished_at, "2026-10-20T21:25:00.000Z");
});

// ─── Evolução para o Personal e resumo do mês ──────────────────
import { estimateOneRm, stagnationAlerts, strengthTrends, weeklyVolumeByGroup } from "../evolution.ts";
import { monthShareText, monthSummary } from "../month-summary.ts";

const evoSession = (date: string, ex: { e: string; max: number; reps?: number; sets?: number; rm?: number; pr?: boolean }[], plan = "A"): SummarySession => ({
  id: date + plan,
  started_at: `${date}T10:00:00Z`,
  date,
  kind: "ficha",
  plan,
  duration: 3600,
  ex: ex.map((x) => ({ e: x.e, max: x.max, vol: x.max * (x.reps ?? 10) * (x.sets ?? 3), sets: x.sets ?? 3, reps: (x.reps ?? 10) * (x.sets ?? 3), pr: !!x.pr, rm: x.rm ?? estimateOneRm(x.max, x.reps ?? 10) })),
});

test("1RM estimado (Epley) só para 1 a 12 repetições", () => {
  assert.equal(estimateOneRm(100, 10), 133.3);
  assert.equal(estimateOneRm(100, 1), 103.3);
  assert.equal(estimateOneRm(100, 15), null);
  assert.equal(estimateOneRm(0, 10), null);
});

test("séries por grupo muscular nas últimas 4 semanas, sem cardio", () => {
  const today = "2026-10-22"; // quinta
  const sessions = [
    evoSession("2026-10-20", [{ e: "supino", max: 60 }, { e: "esteira", max: 0 }]),
    evoSession("2026-10-13", [{ e: "supino", max: 60, sets: 4 }, { e: "remada", max: 50 }]),
    evoSession("2026-09-01", [{ e: "supino", max: 50 }]), // fora da janela
  ];
  const { weeks, groups } = weeklyVolumeByGroup(sessions, { supino: "peito", remada: "costas", esteira: "cardio" }, today);
  assert.deepEqual(weeks, ["2026-09-28", "2026-10-05", "2026-10-12", "2026-10-19"]);
  assert.deepEqual(groups.map((g) => [g.group, g.weeks]), [["peito", [0, 0, 4, 3]], ["costas", [0, 0, 3, 0]]]);
  assert.equal(groups[0].avg, 1.8);
});

test("força estimada: últimas 4 semanas × 4 anteriores", () => {
  const t = strengthTrends([evoSession("2026-09-10", [{ e: "supino", max: 60 }]), evoSession("2026-10-20", [{ e: "supino", max: 66 }])], "2026-10-22");
  assert.equal(t.length, 1);
  assert.equal(t[0].current, 88);
  assert.equal(t[0].previous, 80);
  assert.equal(t[0].deltaPct, 10);
});

test("alerta de estagnação: 3+ semanas sem subir carga", () => {
  const today = "2026-10-22";
  const flat = ["2026-09-24", "2026-10-01", "2026-10-08", "2026-10-15", "2026-10-20"].map((d) => evoSession(d, [{ e: "supino", max: 60 }]));
  const a = stagnationAlerts(flat, today);
  assert.equal(a.length, 1);
  assert.equal(a[0].weeks, 4);
  assert.equal(a[0].sessions, 4);
  // Subiu a carga na semana passada: sem alerta
  assert.equal(stagnationAlerts([...flat.slice(0, 4), evoSession("2026-10-20", [{ e: "supino", max: 62.5 }])], today).length, 0);
  // Mais repetições com a mesma carga também é evolução (força estimada subiu)
  assert.equal(stagnationAlerts([...flat.slice(0, 4), evoSession("2026-10-20", [{ e: "supino", max: 60, reps: 12 }])], today).length, 0);
  // Parou de fazer o exercício há mais de 2 semanas: sem alerta
  assert.equal(stagnationAlerts(flat.slice(0, 3), "2026-10-23").length, 0);
});

test("resumo do mês e texto para compartilhar", () => {
  const sessions = [
    evoSession("2026-09-30", [{ e: "supino", max: 50 }]),
    evoSession("2026-10-01", [{ e: "supino", max: 60, pr: true }], "LOWER"),
    evoSession("2026-10-01", [{ e: "agacho", max: 80 }], "LOWER"),
    evoSession("2026-10-08", [{ e: "agacho", max: 90, pr: true }], "UPPER"),
  ];
  const s = monthSummary(sessions, "2026-10", "2026-10-14", { minutes: 42.4, km: 5.04 });
  assert.equal(s.label, "Outubro de 2026");
  assert.equal(s.sessions, 3);
  assert.equal(s.prevSessions, 1);
  assert.deepEqual(s.activeDays, ["2026-10-01", "2026-10-08"]);
  assert.equal(s.perWeek, 1.5); // 3 treinos em 14 dias
  assert.equal(s.weeksActive, 2);
  assert.deepEqual(s.prs.map((p) => p.id), ["agacho", "supino"]);
  assert.deepEqual(s.topPlan, { name: "LOWER", count: 2 });
  assert.deepEqual(s.cardio, { minutes: 42, km: 5 });
  const text = monthShareText(s, { agacho: "Agachamento", supino: "Supino" });
  assert.match(text, /Meu outubro no BoraTreinar/);
  assert.match(text, /3 treinos em 2 dias/);
  assert.match(text, /2 recordes: Agachamento 90 kg, Supino 60 kg/);
  assert.match(text, /42 min de cardio · 5 km/);
});

// ─── Meta de água ──────────────────────────────────────────────
import { bottleLabel, liters, parseGoal, suggestedGoal } from "../water.ts";

test("meta de água: garrafas, litros, sugestão e meta digitada", () => {
  assert.equal(bottleLabel(500), "500 ml");
  assert.equal(bottleLabel(1500), "1,5 L");
  assert.equal(bottleLabel(2000), "2 L");
  assert.equal(liters(1250), "1,3 L");
  assert.equal(suggestedGoal(80), 2750, "35 ml/kg arredondado a 250 ml");
  assert.equal(suggestedGoal(null), 2000);
  assert.equal(suggestedGoal(30), 1500, "mínimo 1,5 L");
  assert.equal(parseGoal("2,5"), 2500);
  assert.equal(parseGoal("3"), 3000);
  assert.equal(parseGoal("2500"), 2500, "aceita em ml");
  assert.equal(parseGoal("0,2"), null);
  assert.equal(parseGoal("abc"), null);
});

test("app Android: escolhe a release com o maior versionCode que tem .apk", async () => {
  const { parseAppTag, pickLatest } = await import("../app-release.ts");
  assert.deepEqual(parseAppTag("app-v2.0.2-105"), { versionName: "2.0.2", versionCode: 105 });
  assert.equal(parseAppTag("v1.0"), null);
  const rel = (tag: string, name = "BoraTreinar.apk", extra = {}) => ({ tag_name: tag, draft: false, prerelease: false, published_at: "2026-11-10T00:00:00Z", assets: [{ name, size: 37_700_000, browser_download_url: `https://x/${tag}.apk` }], ...extra });
  const best = pickLatest([rel("app-v2.0.0-102"), rel("app-v2.0.2-105"), rel("app-v2.0.1-103"), rel("app-v9.9.9-999", "notas.txt"), rel("app-v3.0.0-300", "a.apk", { draft: true })]);
  assert.equal(best?.versionCode, 105);
  assert.equal(best?.versionName, "2.0.2");
  assert.equal(best?.url, "https://x/app-v2.0.2-105.apk");
  assert.equal(best?.sizeMb, 36);
  assert.equal(pickLatest([]), null);
});

test("roleta: passo de 1 kg no peso livre e 2,5 kg nas máquinas", async () => {
  const { isFreeWeight, loadStep, loadOptions, repsOptions, nearestIndex } = await import("../wheel.ts");
  assert.equal(isFreeWeight("Rosca direta com halteres"), true);
  assert.equal(isFreeWeight("Supino reto com barra"), true);
  assert.equal(isFreeWeight("Agachamento no Smith"), false);
  assert.equal(isFreeWeight("Puxada na polia"), false);
  assert.equal(isFreeWeight("Cadeira extensora"), false);
  assert.equal(isFreeWeight("Leg press 45°"), false);
  assert.equal(loadStep("Remada com halter"), 1);
  assert.equal(loadStep("Remada baixa"), 2.5);
  const machine = loadOptions(60, 2.5);
  assert.deepEqual(machine.slice(0, 4), [0, 2.5, 5, 7.5]);
  assert.ok(machine.includes(60));
  assert.ok(loadOptions(61.3, 2.5).includes(61.3));
  assert.deepEqual(loadOptions(12, 1).slice(10, 14), [10, 11, 12, 13]);
  assert.equal(repsOptions(null).length, 61);
  assert.equal(repsOptions(80).at(-1), 80);
  assert.equal(nearestIndex(machine, 61), machine.indexOf(60));
  assert.equal(nearestIndex(machine, null), 0);
});

test("relógio: séries iniciais da última vez e treino validado", async () => {
  const { watchExercise, watchPayload } = await import("../watch.ts");
  const base = {
    equipment: { id: "e1", name: "Rosca com halteres", muscle_group: "biceps", image_path: null, image_url: null, is_bodyweight: false, intensity_unit: null },
    notes: null, restSeconds: 60, targetSets: 3, repsMin: 8, repsMax: 12, suggestedLoad: null, technique: null, groupedNext: false,
  };
  const withHist = watchExercise({ ...base, history: { last: { date: "x", sets: [{ load: 12, reps: 12 }, { load: 12, reps: 10 }] }, best: 12 } } as never);
  assert.deepEqual(withHist.sets, [{ load: 12, reps: 12 }, { load: 12, reps: 10 }, { load: 12, reps: 10 }]);
  assert.equal(withHist.step, 1);
  assert.equal(withHist.target, "8–12");
  const fresh = watchExercise({ ...base, history: { last: null, best: null } } as never);
  assert.deepEqual(fresh.sets[0], { load: 0, reps: 8 });
  const id = "11111111-1111-4111-8111-111111111111";
  const p = watchPayload({ clientId: id, planId: id, planName: "A", startedAt: "2026-12-09T10:00:00Z", finishedAt: "2026-12-09T11:00:00Z", exercises: [{ equipmentId: id, sets: [{ load: 60, reps: 10, done: true }] }] }, "stu");
  assert.equal(p?.student_id, "stu");
  assert.deepEqual(p?.exercises[0].sets[0], { load_kg: 60, reps: 10, done: true });
  assert.equal(watchPayload({ clientId: "x" }, "stu"), null);
  // Troca no relógio: opções com o histórico do exercício trocado, e a série lembra o original.
  const sub = { equipment: { ...base.equipment, id: "e2", name: "Rosca na polia" }, history: { last: { date: "x", sets: [{ load: 20, reps: 9 }] }, best: 20 } };
  const swappable = watchExercise({ ...base, history: { last: null, best: null }, substitute: sub } as never);
  assert.equal(swappable.optionsFromPersonal, true);
  assert.deepEqual(swappable.options?.map((o) => [o.equipmentId, o.sets.length, o.sets[0].load, o.rest]), [["e2", 3, 20, 60]]);
  const other = "22222222-2222-4222-8222-222222222222";
  const swapped = watchPayload({ clientId: id, planId: id, planName: "A", startedAt: "2026-12-09T10:00:00Z", finishedAt: "2026-12-09T11:00:00Z", exercises: [{ equipmentId: other, replacesId: id, sets: [{ load: 20, reps: 9, done: true }] }] }, "stu");
  assert.equal(swapped?.exercises[0].sets[0].replaced_equipment_id, id);
  assert.equal(watchPayload({ clientId: id, planId: id, startedAt: "2026-12-09T11:00:00Z", finishedAt: "2026-12-09T10:00:00Z", exercises: [] }, "stu"), null);
});

test("importação de execuções: nomes, pasta, correspondência e duplicados", async () => {
  const { fileBaseName, folderGroup, buildPlan } = await import("../media-import.ts");
  assert.equal(fileBaseName("0105 - Supino no smith com o triângulo.gif"), "Supino no smith com o triângulo");
  assert.equal(fileBaseName("cable-cross-over (1).gif"), "cable cross over");
  assert.equal(fileBaseName("SUPINO RETO.gif"), "SUPINO RETO");
  assert.equal(folderGroup("02 - Peito"), "peito");
  assert.equal(folderGroup("06 - Agachamento"), "quadriceps");
  assert.equal(folderGroup("010 - Eretores da Espinha"), "costas");
  assert.equal(folderGroup("xyz"), null);
  const catalog = [{ id: "a", name: "Supino reto com barra", muscle_group: "peito" as const }, { id: "b", name: "Crossover", muscle_group: "peito" as const }];
  const files = [
    { file: "SUPINO RETO COM BARRA.gif", size: 300 },
    { file: "barbell-bench-press.gif", size: 1000 },
    { file: "cable-cross-over.gif", size: 500 },
    { file: "Voador na Máquina.gif", size: 900 },
    { file: "pec-deck-machine-movement.gif", size: 400 },
  ];
  const ai = { itens: [{ i: 1, id: "a" }, { i: 2, id: "zzz", nome: "Crossover" }, { i: 3, id: null, nome: "Voador na máquina", grupo: "peito" }, { i: 4, id: null, nome: "VOADOR NA MÁQUINA", grupo: "xx" }] };
  const plan = buildPlan(files, catalog, "peito", ai);
  assert.equal(plan[0].equipmentId, "a"); // nome exato
  assert.equal(plan[0].duplicate, false); // menor arquivo do supino
  assert.equal(plan[1].equipmentId, "a");
  assert.equal(plan[1].duplicate, true);
  assert.equal(plan[2].equipmentId, "b"); // id inválido, mas o nome bate com o catálogo
  assert.equal(plan[3].equipmentId, null);
  assert.equal(plan[3].name, "Voador na máquina");
  assert.equal(plan[4].group, "peito"); // grupo inválido da IA → o da pasta
  assert.equal(plan[4].duplicate, false); // 400 < 900: fica o menor
  assert.equal(plan[3].duplicate, true);
  assert.equal(buildPlan([{ file: "x-y.gif", size: 1 }], [], "costas", null)[0].name, "X y");
});

test("retrospectiva: datas, sequências, comparações e stories", async () => {
  const { retroYear, retroBannerYear, streaks, weightCompare, loadCompare, quizOptions, forgottenGroup, buildRetro, retroDemo } = await import("../retro.ts");
  assert.equal(retroYear("2026-12-27"), null);
  assert.equal(retroYear("2026-12-28"), 2026);
  assert.equal(retroYear("2027-06-10"), 2026);
  assert.equal(retroBannerYear("2026-12-27"), null);
  assert.equal(retroBannerYear("2026-12-28"), 2026);
  assert.equal(retroBannerYear("2027-01-31"), 2026);
  assert.equal(retroBannerYear("2027-02-01"), null);
  // 3 dias seguidos; semanas: 22/12 (seg) e 29/12 (seg) seguidas, 12/01 quebra.
  assert.deepEqual(streaks(["2026-12-22", "2026-12-23", "2026-12-24", "2026-12-29", "2027-01-12"]), { days: 3, weeks: 2 });
  assert.equal(weightCompare(612_450).text, "102 elefantes");
  assert.equal(weightCompare(5_000).text, "6 Fuscas");
  assert.equal(weightCompare(400).text, "8 sacos de cimento");

  const aluno = buildRetro(retroDemo("aluno", 2026));
  const ids = aluno.slides.map((s) => s.id);
  assert.equal(ids[0], "abertura");
  assert.equal(ids.at(-1), "fim");
  assert.ok(["treinos", "peso", "xodo", "pesado", "tempo-aparelho", "evolucao", "recorde", "cardio", "perfil"].every((i) => ids.includes(i)));
  const evo = aluno.slides.find((x) => x.id === "evolucao")!;
  assert.equal(evo.value, 131); // 40 → 92,5 kg
  assert.match(evo.quip, /fevereiro de 2026/);
  // Itens extras: quiz antes do número, ranking, conquistas, treino longo, esquecido, começo, aulas.
  assert.ok(["quiz", "ranking", "conquistas", "longo", "esquecido", "comeco", "aulas"].every((i) => ids.includes(i)));
  assert.equal(ids.indexOf("quiz") + 1, ids.indexOf("treinos"));
  assert.match(aluno.slides.find((x) => x.id === "longo")!.quip, /05:12/);
  assert.equal(aluno.slides.find((x) => x.id === "esquecido")!.title, "Panturrilha");
  assert.equal(aluno.slides.find((x) => x.id === "comeco")!.value, 354);
  for (const n of [5, 6, 7, 8, 142, 1874]) {
    const q = quizOptions(n);
    assert.equal(q.options.length, 3);
    assert.equal(q.options[q.answer], n.toLocaleString("pt-BR"));
    assert.equal(new Set(q.options).size, 3);
  }
  assert.equal(forgottenGroup({ peito: 10 }), null); // treinou pouco: sem piada
  assert.deepEqual(forgottenGroup({ peito: 100, costas: 90, ombros: 80, biceps: 70, triceps: 60, quadriceps: 90, posterior: 50, gluteos: 40, panturrilha: 5 }), { key: "panturrilha", sets: 5 });
  assert.equal(forgottenGroup({ peito: 50, costas: 50, ombros: 50, biceps: 50, triceps: 50, quadriceps: 50, posterior: 50, gluteos: 50, panturrilha: 50 }), null); // equilibrado
  assert.equal(loadCompare(280).text, "um piano");
  assert.equal(loadCompare(1000).text, "2 vacas");
  assert.equal(loadCompare(5).text, "uma melancia");
  // Sem os campos novos (versão antiga da função): não quebra.
  const antigo = retroDemo("aluno", 2026);
  delete antigo.student!.heaviest;
  delete antigo.student!.evolution;
  assert.ok(buildRetro(antigo).slides.some((x) => x.id === "pesado"));
  assert.equal(aluno.firstName, "Ana");
  const personal = buildRetro(retroDemo("personal", 2026));
  assert.ok(["fichas", "quiz", "pico", "recorde-turma", "aulas-dadas"].every((i) => personal.slides.some((s) => s.id === i)));
  assert.equal(personal.slides.find((s) => s.id === "pico")!.title, "8h da manhã");
  assert.ok(!personal.slides.some((s) => s.id === "xodo"));
  const vazio = buildRetro({ year: 2026, name: "Zé", role: "aluno", student: null, personal: null });
  assert.deepEqual(vazio.slides.map((s) => s.id), ["abertura", "aquecimento", "fim"]);
});

test("retrospectiva: story de calorias só com 5 ou mais treinos com estimativa", async () => {
  const { buildRetro, retroDemo, phoneCharges } = await import("../retro.ts");
  const comKcal = (kcal: { total: number; sessions: number } | null | undefined) => {
    const raw = retroDemo("aluno", 2026);
    raw.student!.kcal = kcal;
    return buildRetro(raw).slides.find((s) => s.id === "calorias");
  };

  const slide = comKcal({ total: 3994, sessions: 19 })!;
  assert.equal(slide.value, 3990); // arredonda só o total, para a dezena
  assert.match(slide.quip, /235 vezes/); // 3990 ÷ 17 kcal por carga
  assert.match(slide.unit!, /estimativa/); // nunca parece número medido
  assert.match(slide.share, /3\.990 kcal/);

  assert.ok(comKcal({ total: 900, sessions: 5 }));
  assert.equal(comKcal({ total: 900, sessions: 4 }), undefined);
  assert.equal(comKcal({ total: 0, sessions: 0 }), undefined);
  assert.equal(comKcal(null), undefined);
  assert.equal(comKcal(undefined), undefined); // servidor antigo: sem o campo
  assert.equal(phoneCharges(18_400), 1082);

  // O Personal não vê calorias de aluno nenhum (deixariam adivinhar o peso).
  assert.ok(!buildRetro(retroDemo("personal", 2026)).slides.some((s) => s.id === "calorias"));
});

test("calorias do treino: estimativa por MET, peso e tempo (gasto ativo)", async () => {
  const { estimateCalories, caloriesLabel } = await import("../calories.ts");
  const forca = (n: number, done = true) => ({ name: "Supino reto com barra", cardio: false, sets: Array.from({ length: n }, () => ({ done })) });

  // Sem peso (ou peso absurdo): não estima, a tela pede o peso.
  assert.equal(estimateCalories({ weightKg: null, durationSec: 3600, exercises: [forca(10)] }), null);
  assert.equal(estimateCalories({ weightKg: 12, durationSec: 3600, exercises: [forca(10)] }), null);

  // 60 min de musculação, 72,5 kg: (3,5 − 1) × 72,5 × 1 h ≈ 181 → 180 kcal; ≈ 55 min de caminhada.
  assert.deepEqual(estimateCalories({ weightKg: 72.5, durationSec: 3600, exercises: [forca(10)] }), { kcal: 180, walkMin: 55 });

  // App esquecido aberto: no máximo 8 min por série feita (3 séries em 2 h → conta 24 min).
  assert.equal(estimateCalories({ weightKg: 72.5, durationSec: 7200, exercises: [forca(3)] })!.kcal, 70);

  // Série não feita não conta.
  assert.equal(estimateCalories({ weightKg: 72.5, durationSec: 3600, exercises: [forca(4, false)] }), null);

  // Esteira 30 min a 9 km/h e 1% (equação de corrida do ACSM): ≈ 325 → 320 kcal.
  const esteira = { name: "Esteira", cardio: true, sets: [{ done: true, minutes: 30, speedKmh: 9, inclinePct: 1 }] };
  assert.equal(estimateCalories({ weightKg: 72.5, durationSec: 1800, exercises: [esteira] })!.kcal, 320);

  // Caminhada na esteira gasta menos que a corrida, no mesmo tempo.
  const andando = { name: "Esteira", cardio: true, sets: [{ done: true, minutes: 30, speedKmh: 5, inclinePct: 0 }] };
  assert.ok(estimateCalories({ weightKg: 72.5, durationSec: 1800, exercises: [andando] })!.kcal < 150);

  // Bicicleta 20 min: (6,8 − 1) × 72,5 × 1/3 ≈ 140 kcal. Musculação + cardio somam sem contar o cardio duas vezes.
  const bike = { name: "Bicicleta ergométrica", cardio: true, sets: [{ done: true, minutes: 20 }] };
  assert.equal(estimateCalories({ weightKg: 72.5, durationSec: 1200, exercises: [bike] })!.kcal, 140);
  assert.equal(estimateCalories({ weightKg: 72.5, durationSec: 4800, exercises: [forca(10), bike] })!.kcal, 320);

  // Treino curtinho: menos de 10 kcal aparece como "< 10".
  const curto = estimateCalories({ weightKg: 72.5, durationSec: 60, exercises: [forca(1)] })!;
  assert.ok(curto.kcal < 10);
  assert.equal(caloriesLabel(curto.kcal), "< 10");
  assert.equal(caloriesLabel(180), "≈ 180");
  assert.equal(caloriesLabel(1250), "≈ 1.250");
  assert.equal(curto.walkMin, 0); // sem comparação para treino muito curto
});

// Os mesmos casos estão em supabase/tests/38_energia_treino.test.sql (a conta do banco em SQL).
test("calorias: casos de referência iguais aos do banco (private.session_kcal)", async () => {
  const { activeCalories, estimateCalories } = await import("../calories.ts");
  const forca = (n: number) => ({ name: "Supino reto com barra", cardio: false, sets: Array.from({ length: n }, () => ({ done: true })) });
  const banco = (input: Parameters<typeof activeCalories>[0]) => {
    const raw = activeCalories(input);
    return raw === null ? null : Math.round(raw);
  };

  // Musculação, 80 kg, 45 min, 12 séries: 2,5 × 80 × 0,75 h = 150.
  assert.equal(banco({ weightKg: 80, durationSec: 45 * 60, exercises: [forca(12)] }), 150);
  // Esteira 20 min a 8 km/h e 1%, 70 kg: ≈ 185,8 → o banco guarda 186, a tela mostra ≈ 190.
  const esteira = { name: "Esteira", cardio: true, sets: [{ done: true, minutes: 20, speedKmh: 8, inclinePct: 1 }] };
  assert.ok(Math.abs(activeCalories({ weightKg: 70, durationSec: 20 * 60, exercises: [esteira] })! - 185.78) < 0.01);
  assert.equal(banco({ weightKg: 70, durationSec: 20 * 60, exercises: [esteira] }), 186);
  assert.equal(estimateCalories({ weightKg: 70, durationSec: 20 * 60, exercises: [esteira] })!.kcal, 190);
  // Bicicleta 15 min + 9 séries, 65 kg, 60 min: 94,25 + 121,875 ≈ 216,1 → 216.
  const bike = { name: "Bicicleta ergométrica", cardio: true, sets: [{ done: true, minutes: 15 }] };
  assert.equal(banco({ weightKg: 65, durationSec: 60 * 60, exercises: [bike, forca(9)] }), 216);
  // Teto de 8 min por série: 90 kg, 120 min, 3 séries → conta 24 min = 90.
  assert.equal(banco({ weightKg: 90, durationSec: 120 * 60, exercises: [forca(3)] }), 90);
  // Caminhada na esteira (abaixo de 6,5 km/h): 5 km/h e 2%, 30 min, 75 kg ≈ 121,4 → 121.
  const caminhada = { name: "Esteira", cardio: true, sets: [{ done: true, minutes: 30, speedKmh: 5, inclinePct: 2 }] };
  assert.equal(banco({ weightKg: 75, durationSec: 30 * 60, exercises: [caminhada] }), 121);
  // Nome com acento (Elíptico, MET 5): 4 × 60 × 10/60 = 40.
  const eliptico = { name: "Elíptico", cardio: true, sets: [{ done: true, minutes: 10 }] };
  assert.equal(banco({ weightKg: 60, durationSec: 10 * 60, exercises: [eliptico] }), 40);
  // Sem peso: nada.
  assert.equal(activeCalories({ weightKg: null, durationSec: 3600, exercises: [forca(10)] }), null);
});

test("Health Connect: calorias só vão quando nenhum outro app registrou o mesmo treino", async () => {
  const { planCalories, toExportItem } = await import("../health-connect/shared.ts");
  const at = (h: number, m = 0) => new Date(Date.UTC(2026, 11, 27, h, m)).toISOString();
  const item = { id: "t1", title: "Treino A", start: at(18), end: at(19), category: "musculacao" as const, distance_m: null, kcal: 186 };
  // Sem outro app no horário: grava.
  assert.deepEqual(planCalories([item], []), { write: [item], remove: [] });
  // Outro app cobriu 30 de 60 min (50%): não grava, e tira o que já tinha ido.
  assert.deepEqual(planCalories([item], [{ start: at(17, 30), end: at(18, 30) }]), { write: [], remove: ["t1"] });
  // Só 20 min em comum: grava.
  assert.equal(planCalories([item], [{ start: at(17), end: at(18, 20) }]).write.length, 1);
  // Dois registros sobrepostos não contam em dobro (20 min juntos, não 40).
  const twice = [{ start: at(18), end: at(18, 20) }, { start: at(18), end: at(18, 20) }];
  assert.equal(planCalories([item], twice).write.length, 1);
  // Dois trechos separados somam (20 + 20 = 40 min).
  assert.equal(planCalories([item], [{ start: at(18), end: at(18, 20) }, { start: at(18, 40), end: at(19) }]).write.length, 0);
  // Sem conseguir ler os outros apps, não dá para conferir: não grava nem apaga nada.
  assert.deepEqual(planCalories([item], null), { write: [], remove: [] });
  // Sem estimativa (sem peso, ou servidor antigo): não grava.
  assert.deepEqual(planCalories([{ ...item, kcal: null }, { ...item, kcal: undefined }], []), { write: [], remove: [] });

  const session = { id: "t1", plan_name: "Treino A", started_at: at(18), finished_at: at(19), sets: [{ done: true, distance_km: null, equipment: { name: "Supino", muscle_group: "peito" } }] };
  assert.equal(toExportItem({ ...session, kcal: 186 })!.kcal, 186);
  assert.equal(toExportItem({ ...session, kcal: 0 })!.kcal, null);
  assert.equal(toExportItem(session)!.kcal, null);
});

test("calorias do período: treino sem estimativa não vira zero e não entra em comparação", async () => {
  const { energyTotal, energyCoverage, energyComparable } = await import("../calories.ts");
  const rows = [
    { session_id: "a", kcal: 186 },
    { session_id: "b", kcal: 144 },
    { session_id: "fora", kcal: 999 },
  ];
  const full = energyTotal(["a", "b"], rows);
  assert.deepEqual(full, { kcal: 330, withEstimate: 2, sessions: 2 });
  assert.equal(energyCoverage(full), null);
  const partial = energyTotal(["a", "b", "sem-peso"], rows);
  assert.deepEqual(partial, { kcal: 330, withEstimate: 2, sessions: 3 });
  assert.equal(energyCoverage(partial), "em 2 de 3 treinos");
  // Personal sem permissão para ver o peso: o banco não devolve linha nenhuma.
  assert.equal(energyTotal(["a", "b"], []).withEstimate, 0);
  assert.equal(energyComparable(full, energyTotal(["a"], rows)), true);
  assert.equal(energyComparable(full, partial), false);
  assert.equal(energyComparable(partial, full), false);
  assert.equal(energyComparable(full, energyTotal([], rows)), false);
});

test("roundKcal arredonda igual à tela e os totais só arredondam no final", async () => {
  const { roundKcal, estimateCalories } = await import("../calories.ts");
  assert.equal(roundKcal(7.4), 7);
  assert.equal(roundKcal(9.6), 10);
  assert.equal(roundKcal(186), 190);
  assert.equal(roundKcal(184), 180);
  // Somar os inteiros e arredondar no fim: 3 × 184 = 552 → 550 (arredondando cada um daria 540).
  assert.equal(roundKcal(184 + 184 + 184), 550);
  // estimateCalories continua mostrando o mesmo que antes.
  const forca = { name: "Supino", cardio: false, sets: Array.from({ length: 10 }, () => ({ done: true })) };
  assert.equal(estimateCalories({ weightKg: 72.5, durationSec: 3600, exercises: [forca] })!.kcal, roundKcal(181.25));
});

test("boas-vindas: cada conta recebe o e-mail certo, uma vez só", async () => {
  const { welcomeDue } = await import("../welcome-email.ts");
  const created = "2027-01-10T12:00:00Z";
  const at = (days: number) => Date.parse(created) + days * 86_400_000;
  const base = { role: "personal", createdAt: created, confirmed: true, hasStudent: false, sent: [] as ("personal_d0" | "personal_d2" | "aluno_d0")[] };

  assert.equal(welcomeDue(base, at(0)), "personal_d0");
  assert.equal(welcomeDue({ ...base, role: "aluno" }, at(0)), "aluno_d0");
  assert.equal(welcomeDue({ ...base, confirmed: false }, at(0)), null); // ainda não confirmou o e-mail
  assert.equal(welcomeDue({ ...base, sent: ["personal_d0"] }, at(1)), null); // não manda o dia 0 duas vezes
  assert.equal(welcomeDue({ ...base, role: "admin" }, at(0)), null);

  const d0: typeof base = { ...base, sent: ["personal_d0"] };
  assert.equal(welcomeDue(d0, at(2)), "personal_d2");
  assert.equal(welcomeDue({ ...d0, hasStudent: true }, at(2)), null); // já tem aluno
  assert.equal(welcomeDue({ ...base, sent: ["personal_d0", "personal_d2"] }, at(3)), null); // é o único lembrete
  assert.equal(welcomeDue(d0, at(8)), null); // passou da hora
  assert.equal(welcomeDue(base, at(2.5)), "personal_d0"); // o primeiro atrasou: um de cada vez
  assert.equal(welcomeDue({ ...base, role: "aluno", sent: ["aluno_d0"] }, at(2)), null);

  // Redefinir a senha meses depois não manda "bem-vindo", nem conta criada antes da estreia.
  assert.equal(welcomeDue({ ...base, role: "aluno" }, at(90)), null);
  assert.equal(welcomeDue({ ...base, createdAt: "2026-12-26T12:00:00Z" }, Date.parse("2026-12-27T12:00:00Z")), null);
});

test("boas-vindas: textos com links completos, nomes protegidos e sem cobrança", async () => {
  const { welcomeEmail } = await import("../welcome-email.ts");
  const o = { fullName: "Ana <b>Souza", appUrl: "https://app.exemplo" };
  const convite = welcomeEmail("aluno_d0", { ...o, personalName: "Léo & Cia <script>" });
  assert.match(convite.html, /Fala, Ana!/);
  assert.match(convite.html, /Léo &amp; Cia &lt;script&gt;/);
  assert.ok(!convite.html.includes("<script>"));
  assert.match(convite.html, /href="https:\/\/app\.exemplo\/aluno#fichas"/);
  assert.match(welcomeEmail("aluno_d0", o).html, /aluno\/treinos-prontos/); // sem Personal: outro caminho
  assert.ok(!welcomeEmail("aluno_d0", o).html.includes("seu Personal,"));
  assert.match(welcomeEmail("personal_d0", { ...o, fullName: "<img src=x>" }).html, /&lt;img/);
  for (const kind of ["personal_d0", "personal_d2", "aluno_d0"] as const) {
    const { subject, html } = welcomeEmail(kind, o);
    assert.match(subject, / — BoraTreinar$/);
    assert.ok(!/href="\//.test(html)); // link relativo não abre no e-mail
    assert.ok(!/premium|mensalidade|assinatura/i.test(html));
  }
});
