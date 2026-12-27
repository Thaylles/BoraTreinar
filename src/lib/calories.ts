/**
 * Calorias do treino: estimativa do gasto ATIVO (sem o gasto de repouso), por MET × peso × tempo.
 * Fontes: Compendium of Physical Activities (2024) para musculação e aparelhos de cardio, e as
 * equações do ACSM para caminhada e corrida na esteira (velocidade e inclinação).
 * É uma estimativa (erro típico de ±25%): a tela sempre mostra "≈" e diz que é estimativa.
 * Função pura, usada pelo site e pelo app.
 *
 * ATENÇÃO: o banco tem uma cópia desta conta em SQL (private.session_kcal, migração
 * 20261227010000_energia_treino.sql), que grava as calorias de cada treino. Mudou aqui, mude lá
 * também: os casos de referência do teste unitário e de supabase/tests/38_energia_treino.test.sql
 * precisam continuar dando o mesmo resultado.
 */

export type CalorieSet = { done: boolean; minutes?: number | null; speedKmh?: number | null; inclinePct?: number | null };
export type CalorieExercise = { name: string; cardio: boolean; sets: CalorieSet[] };
export type CalorieEstimate = { kcal: number; walkMin: number };

/** Musculação com vários exercícios, 8 a 15 repetições (Compendium 02054). */
const MET_STRENGTH = 3.5;
/** Caminhada a ~5 km/h (Compendium 17355): base da comparação "≈ N min de caminhada". */
const MET_WALK = 3.8;
/** Teto de tempo por série feita: o app esquecido aberto não infla o número. */
const MAX_MIN_PER_SET = 8;

const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** MET de uma série de cardio, pelo aparelho e, na esteira, pela velocidade e inclinação. */
function cardioMet(name: string, set: CalorieSet): number {
  const n = normalize(name);
  if (/esteira|corrida|caminhada/.test(n)) {
    const kmh = set.speedKmh ?? 0;
    if (kmh <= 0) return 4.8; // esteira sem velocidade anotada: caminhada moderada (17358)
    const v = (kmh * 1000) / 60; // m/min
    const grade = Math.max(0, set.inclinePct ?? 0) / 100;
    const vo2 = kmh < 6.5 ? 0.1 * v + 1.8 * v * grade + 3.5 : 0.2 * v + 0.9 * v * grade + 3.5;
    return vo2 / 3.5;
  }
  if (/bicicleta|bike|spinning|ergometrica/.test(n)) return 6.8;
  if (/eliptic|transport/.test(n)) return 5.0;
  if (/remo/.test(n)) return 7.0;
  if (/escada|stair/.test(n)) return 9.0;
  return 5.0;
}

type CalorieInput = { weightKg: number | null | undefined; durationSec: number; exercises: CalorieExercise[] };

/** Calorias ativas do treino, sem arredondar (o banco guarda este número arredondado para inteiro). null = sem peso válido ou nada feito. */
export function activeCalories(input: CalorieInput): number | null {
  const kg = input.weightKg ?? 0;
  if (!(kg >= 25 && kg <= 300)) return null;

  let cardioMin = 0;
  let cardioKcal = 0;
  let strengthSets = 0;
  for (const ex of input.exercises) {
    for (const set of ex.sets) {
      if (!set.done) continue;
      if (ex.cardio) {
        const min = Math.max(0, set.minutes ?? 0);
        cardioMin += min;
        cardioKcal += (cardioMet(ex.name, set) - 1) * kg * (min / 60);
      } else {
        strengthSets += 1;
      }
    }
  }

  const totalMin = Math.max(0, input.durationSec) / 60;
  const strengthMin = strengthSets ? Math.min(Math.max(0, totalMin - cardioMin), strengthSets * MAX_MIN_PER_SET) : 0;
  const raw = cardioKcal + (MET_STRENGTH - 1) * kg * (strengthMin / 60);
  return raw > 0 ? raw : null;
}

/** Arredondamento da tela: a partir de 10 kcal, para a dezena (186 → 190). Use também nos totais, só no final. */
export const roundKcal = (n: number) => (n >= 10 ? Math.round(n / 10) * 10 : Math.round(n));

/** Estima as calorias ativas do treino. Sem peso válido, devolve null (a tela pede o peso). */
export function estimateCalories(input: CalorieInput): CalorieEstimate | null {
  const raw = activeCalories(input);
  if (raw === null) return null;
  const walk = raw / ((MET_WALK - 1) * (input.weightKg as number) / 60);
  return { kcal: roundKcal(raw), walkMin: walk >= 5 ? Math.round(walk / 5) * 5 : 0 };
}

/** "≈ 240" ou "< 10" (treino curtinho). */
export const caloriesLabel = (kcal: number) => (kcal < 10 ? "< 10" : `≈ ${kcal.toLocaleString("pt-BR")}`);

/** Calorias de um período: total (sem arredondar) e quantos dos treinos têm estimativa. */
export type EnergyTotal = { kcal: number; withEstimate: number; sessions: number };

/** Soma as calorias guardadas de um conjunto de treinos. Treino sem estimativa não conta como zero. */
export function energyTotal(sessionIds: string[], rows: { session_id: string; kcal: number }[]): EnergyTotal {
  const byId = new Map(rows.map((r) => [r.session_id, r.kcal]));
  const known = sessionIds.flatMap((id) => byId.get(id) ?? []);
  return { kcal: known.reduce((a, k) => a + k, 0), withEstimate: known.length, sessions: sessionIds.length };
}

/** "em 3 de 4 treinos", quando falta estimativa em algum; null quando o total cobre todos. */
export const energyCoverage = (e: EnergyTotal) => (e.withEstimate < e.sessions ? `em ${e.withEstimate} de ${e.sessions} treinos` : null);

/** Só compara períodos em que todos os treinos têm estimativa: senão a diferença seria falsa. */
export const energyComparable = (now: EnergyTotal, before: EnergyTotal) =>
  before.sessions > 0 && now.withEstimate === now.sessions && before.withEstimate === before.sessions;
