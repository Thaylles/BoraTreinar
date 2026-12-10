/** App do relógio: formatos simples trocados com o Wear OS (funções puras). */
import type { RunnerExercise } from "@/components/workout/workout-runner";
import type { SessionPayload } from "@/lib/outbox";
import { loadStep } from "./wheel.ts";

export type WatchSet = { load: number; reps: number };
export type WatchExercise = {
  equipmentId: string;
  name: string;
  cardio: boolean;
  /** Passo da carga na coroa: 1 kg (peso livre) ou 2,5 kg (máquina). */
  step: number;
  rest: number;
  target: string | null;
  notes: string | null;
  sets: WatchSet[];
};

/**
 * Séries iniciais iguais às do celular: as repetições e a carga da última vez naquele
 * exercício, série por série; sem histórico, a meta e a carga sugerida da ficha.
 * No cardio, `reps` são os minutos.
 */
export function watchExercise(ex: RunnerExercise): WatchExercise {
  const cardio = ex.equipment.muscle_group === "cardio";
  const last = ex.history.last?.sets ?? [];
  const count = Math.max(1, ex.targetSets);
  const sets = Array.from({ length: count }, (_, i) => {
    const prev = last[i] ?? last[last.length - 1];
    if (cardio) return { load: 0, reps: Math.round(prev?.minutes ?? prev?.reps ?? ex.repsMin ?? 0) };
    return { load: prev?.load ?? ex.suggestedLoad ?? 0, reps: prev?.reps ?? ex.repsMin ?? 0 };
  });
  const target =
    ex.repsMin == null ? null : `${ex.repsMin}${ex.repsMax != null && ex.repsMax !== ex.repsMin ? `–${ex.repsMax}` : ""}${cardio ? " min" : ""}`;
  return {
    equipmentId: ex.equipment.id,
    name: ex.equipment.name,
    cardio,
    step: loadStep(ex.equipment.name),
    rest: ex.restSeconds ?? 0,
    target,
    notes: ex.notes ?? null,
    sets,
  };
}

/** O que o relógio manda ao terminar o treino. */
export type WatchWorkout = {
  clientId: string;
  planId: string;
  planName: string | null;
  startedAt: string;
  finishedAt: string;
  exercises: { equipmentId: string; cardio?: boolean; sets: { load: number; reps: number; done: boolean }[] }[];
};

const num = (v: unknown, max: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(0, n)) : 0;
};
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Valida o treino do relógio e monta o mesmo formato salvo pelo site/app. Devolve null se inválido. */
export function watchPayload(raw: unknown, studentId: string): SessionPayload | null {
  const w = (raw ?? {}) as Partial<WatchWorkout>;
  if (typeof w.clientId !== "string" || !UUID.test(w.clientId)) return null;
  if (typeof w.planId !== "string" || !UUID.test(w.planId)) return null;
  const started = Date.parse(String(w.startedAt));
  const finished = Date.parse(String(w.finishedAt));
  if (!Number.isFinite(started) || !Number.isFinite(finished) || finished < started) return null;
  if (!Array.isArray(w.exercises) || !w.exercises.length || w.exercises.length > 40) return null;
  const exercises = w.exercises
    .filter((e) => e && typeof e.equipmentId === "string" && UUID.test(e.equipmentId) && Array.isArray(e.sets))
    .map((e) => ({
      equipment_id: e.equipmentId,
      sets: e.sets.slice(0, 20).map((s) => {
        const reps = Math.round(num(s?.reps, 1000));
        return e.cardio
          ? { load_kg: 0, reps, done: s?.done === true, duration_min: reps || null }
          : { load_kg: Math.round(num(s?.load, 1000) * 100) / 100, reps, done: s?.done === true };
      }),
    }))
    .filter((e) => e.sets.length);
  if (!exercises.length) return null;
  return {
    client_id: w.clientId,
    student_id: studentId,
    plan_id: w.planId,
    plan_name: typeof w.planName === "string" ? w.planName.slice(0, 120) : null,
    kind: "ficha",
    started_at: new Date(started).toISOString(),
    finished_at: new Date(finished).toISOString(),
    exercises,
  };
}
