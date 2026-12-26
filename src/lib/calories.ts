/**
 * Calorias do treino: estimativa do gasto ATIVO (sem o gasto de repouso), por MET × peso × tempo.
 * Fontes: Compendium of Physical Activities (2024) para musculação e aparelhos de cardio, e as
 * equações do ACSM para caminhada e corrida na esteira (velocidade e inclinação).
 * É uma estimativa (erro típico de ±25%): a tela sempre mostra "≈" e diz que é estimativa.
 * Função pura, usada pelo site e pelo app.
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

/** Estima as calorias ativas do treino. Sem peso válido, devolve null (a tela pede o peso). */
export function estimateCalories(input: { weightKg: number | null | undefined; durationSec: number; exercises: CalorieExercise[] }): CalorieEstimate | null {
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
  if (raw <= 0) return null;

  const kcal = raw >= 10 ? Math.round(raw / 10) * 10 : Math.round(raw);
  const walk = raw / ((MET_WALK - 1) * kg / 60);
  return { kcal, walkMin: walk >= 5 ? Math.round(walk / 5) * 5 : 0 };
}

/** "≈ 240" ou "< 10" (treino curtinho). */
export const caloriesLabel = (kcal: number) => (kcal < 10 ? "< 10" : `≈ ${kcal.toLocaleString("pt-BR")}`);
