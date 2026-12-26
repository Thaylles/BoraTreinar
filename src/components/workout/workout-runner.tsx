"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  CloudOff,
  Flame,
  Footprints,
  Scale,
  History,
  Loader2,
  Minus,
  Pause,
  Play,
  Plus,
  SkipForward,
  TrendingUp,
  Trophy,
  X,
} from "lucide-react";
import { equipmentImageSrc, groupLabel, type MuscleGroup } from "@/lib/catalog";
import { MediaPreview } from "@/components/exercise-media/media-preview";
import { formatRest, formatKg, techniqueInfo, type Technique } from "@/lib/plans";
import { suggestProgression } from "@/lib/progression";
import { draftStore, outbox, type SessionPayload } from "@/lib/outbox";
import type { ExerciseHistoryInfo } from "@/lib/history-server";
import { saveSession, suggestSubstitutes, swapCatalog, swapOptionFor } from "@/app/treino-actions";
import { ExercisePicker, type CatalogItem } from "@/components/plans/exercise-picker";
import { SessionRating } from "@/components/workout/session-rating";
import { Button } from "@/components/ui/button";
import { Alert } from "@/components/ui/alert";
import { cn } from "@/lib/cn";
import { caloriesLabel, estimateCalories, type CalorieEstimate } from "@/lib/calories";
import { cardioSetLine, type IntensityUnit } from "@/lib/cardio";
import { guessBar, warmupSets } from "@/lib/plates";
import { loadOptions, loadStep, repsOptions } from "@/lib/wheel";
import { WheelPicker } from "@/components/workout/wheel-picker";
import { WaterQuickAdd } from "@/components/water/water-quick-add";
import { cardioOnlyMinutes, sessionWindow } from "@/lib/session-window";

export type RunnerExercise = {
  equipment: {
    id: string;
    name: string;
    muscle_group: MuscleGroup;
    image_path: string | null;
    image_url: string | null;
    is_bodyweight: boolean;
    /** Cardio: velocidade/inclinação (esteira) ou nível (bicicleta, elíptico). */
    intensity_unit?: IntensityUnit | null;
    /** Execução aprovada pelo admin (GIF ou vídeo curto). */
    demo?: { url: string; kind: "gif" | "video" } | null;
  };
  notes: string | null;
  restSeconds: number;
  targetSets: number;
  repsMin: number | null;
  repsMax: number | null;
  suggestedLoad: number | null;
  history: ExerciseHistoryInfo;
  /** Técnica avançada da ficha (bi-set, drop-set…). */
  technique?: Technique | null;
  /** Quantos exercícios seguintes fazem parte do mesmo bi-set/tri-set (sem descanso até lá). */
  groupedNext?: number;
  /** Substituto indicado pelo Personal para quando o aparelho estiver ocupado. */
  substitute?: SwapOption | null;
  /** Sem substituto do Personal: candidatos do mesmo grupo (a IA escolhe 1–2 na hora). */
  alternatives?: SwapOption[];
};

/** Exercício para troca, já com o histórico do aluno nele. */
export type SwapOption = { equipment: RunnerExercise["equipment"]; history: ExerciseHistoryInfo };
type SwapSource = "personal" | "ia" | "regras" | "escolha";

/**
 * No cardio, `reps` guarda os minutos; os demais campos são do painel do aparelho.
 * `clock`: cronômetro regressivo do cardio (total em segundos; rodando até `endsAt` ou pausado com `left`).
 */
type SetState = {
  load: string;
  reps: string;
  done: boolean | null;
  km?: string;
  speed?: string;
  incline?: string;
  level?: string;
  clock?: { total: number; endsAt?: number; left?: number };
};
/** Treino esquecido: quando começou (ISO), quanto durou e o rótulo ("Ontem às 18:30"). */
export type BackdateInfo = { startedAt: string; minutes: number; label: string };
/** `swap`: exercício feito no lugar do da ficha (aparelho ocupado). */
/** Aquecimento do exercício (fica no rascunho: sair e voltar não perde o que foi marcado). */
type WarmupState = { status: "aberto" | "feito" | "pulado"; done: boolean[] };
type ExerciseState = { rest: number; sets: SetState[]; swap?: { id: string; source: SwapSource; option?: SwapOption }; warmup?: WarmupState };
/** title/href: para o aviso "treino em aberto" na tela inicial poder retomar. */
type Draft = { v: 1; clientId: string; startedAt: string; exercises: ExerciseState[]; title?: string; href?: string };
type Timer = { endsAt: number; total: number; exercise: number } | null;
type Summary = {
  duration: number;
  doneSets: number;
  volume: number;
  prs: string[];
  offline: boolean;
  sessionId?: string;
  /** Calorias estimadas (só para o próprio aluno). */
  calories?: CalorieEstimate | null;
  /** Aluno sem peso registrado: no lugar das calorias, o convite para registrar. */
  needsWeight?: boolean;
};

const fmtNum = (n: number) => n.toLocaleString("pt-BR", { maximumFractionDigits: 2 });
const parseNum = (s: string) => {
  const n = Number(s.replace(",", ".").trim());
  return Number.isFinite(n) && n >= 0 ? n : 0;
};
const optNum = (s: string | undefined) => (s == null || s.trim() === "" ? null : parseNum(s));
const str = (n: number | null | undefined) => (n == null ? "" : fmtNum(n));
const isCardioEx = (ex: RunnerExercise) => ex.equipment.muscle_group === "cardio";

const clock = (sec: number) => {
  const s = Math.max(0, Math.round(sec));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  return h ? `${h}:${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}` : `${m}:${String(r).padStart(2, "0")}`;
};

function initialExercises(list: RunnerExercise[]): ExerciseState[] {
  return list.map((ex) => ({ rest: ex.restSeconds, sets: initialSets(ex) }));
}

/** O exercício que vale agora: o da ficha ou o escolhido na troca. */
function effectiveExercise(ex: RunnerExercise, state: ExerciseState | undefined): RunnerExercise {
  const id = state?.swap?.id;
  if (!id) return ex;
  const opt = state.swap?.option ?? [ex.substitute, ...(ex.alternatives ?? [])].find((o) => o?.equipment.id === id);
  return opt ? { ...ex, equipment: opt.equipment, history: opt.history, suggestedLoad: null } : ex;
}

function initialSets(ex: RunnerExercise): SetState[] {
    const last = ex.history.last?.sets ?? [];
    const count = Math.max(1, ex.targetSets);
    return Array.from({ length: count }, (_, i) => {
        const prev = last[i] ?? last[last.length - 1];
        if (isCardioEx(ex)) {
          const minutes = prev?.minutes ?? prev?.reps ?? ex.repsMin ?? null;
          return {
            load: "0",
            reps: minutes == null ? "" : fmtNum(minutes),
            km: str(prev?.km),
            speed: str(prev?.speed),
            incline: str(prev?.incline),
            level: str(prev?.level),
            done: null,
          };
        }
        const load = prev?.load ?? ex.suggestedLoad ?? (ex.equipment.is_bodyweight ? 0 : null);
        // Repetições da última vez naquele exercício, série por série (12, 12, 10 → 12, 12, 10); sem histórico, a meta da ficha.
        const reps = prev?.reps ?? ex.repsMin ?? null;
        return { load: load == null ? "" : fmtNum(load), reps: reps == null ? "" : String(reps), done: null };
    });
}

/** Bipe curto via Web Audio (o AudioContext é criado num toque do usuário). */
function useBeeper() {
  const ctx = useRef<AudioContext | null>(null);
  const unlock = useCallback(() => {
    if (!ctx.current && typeof window !== "undefined") {
      // iPhone: "playback" faz o bipe tocar mesmo com a chave do silencioso (Safari 17+);
      // webkitAudioContext cobre iOS antigos.
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession;
      if (session) session.type = "playback";
      const Ctor = window.AudioContext ?? (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) ctx.current = new Ctor();
    }
    void ctx.current?.resume();
  }, []);
  const beep = useCallback(() => {
    const ac = ctx.current;
    if (ac) {
      // Safari "interrompe" o áudio quando o app vai para o fundo; retoma antes de tocar.
      if (ac.state !== "running") void ac.resume();
      [0, 0.25, 0.5].forEach((t, i) => {
        const osc = ac.createOscillator();
        const gain = ac.createGain();
        osc.frequency.value = i === 2 ? 1320 : 880;
        gain.gain.setValueAtTime(0.0001, ac.currentTime + t);
        gain.gain.exponentialRampToValueAtTime(0.4, ac.currentTime + t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + t + 0.2);
        osc.connect(gain).connect(ac.destination);
        osc.start(ac.currentTime + t);
        osc.stop(ac.currentTime + t + 0.22);
      });
    }
    navigator.vibrate?.([300, 120, 300, 120, 500]);
  }, []);
  return { unlock, beep };
}

/** Mantém a tela ligada durante o treino (Screen Wake Lock API). */
function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || !("wakeLock" in navigator)) return;
    let lock: WakeLockSentinel | null = null;
    const request = async () => {
      try {
        lock = await navigator.wakeLock.request("screen");
      } catch {
        /* sem permissão / bateria fraca */
      }
    };
    const onVisible = () => document.visibilityState === "visible" && request();
    request();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, [active]);
}

function EmptyWorkoutWarning({ onDiscard }: { onDiscard: () => void }) {
  return (
    <div role="alert" className="mb-4 rounded-2xl border-2 border-pitanga-500/50 bg-pitanga-500/10 px-4 py-3 text-sm">
      <p className="font-display font-bold text-pitanga-600">Nenhuma série marcada como feita</p>
      <p className="mt-1 text-muted">
        Toque em ✓ nas séries que você fez para salvar o treino. Se não treinou, descarte para não ficar um treino vazio no histórico.
      </p>
      <button type="button" onClick={onDiscard} className="mt-2 font-semibold text-pitanga-600 underline underline-offset-4">
        Descartar treino
      </button>
    </div>
  );
}

export function WorkoutRunner({
  studentId,
  planId,
  planName,
  kind,
  exercises,
  storageKey,
  backHref,
  loggedByInstructor = false,
  backdate = null,
  weightKg,
}: {
  studentId: string;
  planId: string | null;
  planName: string;
  kind: "ficha" | "livre";
  exercises: RunnerExercise[];
  storageKey: string;
  backHref: string;
  loggedByInstructor?: boolean;
  /** Registro de um treino que já aconteceu (sem cronômetros). */
  backdate?: BackdateInfo | null;
  /** Último peso do aluno (para estimar as calorias no fim). `null`: sem peso recente; ausente: não se sabe. */
  weightKg?: number | null;
}) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [resumed, setResumed] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const [timer, setTimer] = useState<Timer>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [emptyWarn, setEmptyWarn] = useState(false);
  const [summary, setSummary] = useState<Summary | null>(null);
  const { unlock, beep } = useBeeper();
  const beepedFor = useRef<number | null>(null);

  // Carrega o rascunho (se o treino foi interrompido) ou começa um novo.
  useEffect(() => {
    const saved = draftStore.get<Draft>(storageKey);
    if (saved?.v === 1 && saved.exercises.length === exercises.length) {
      setDraft(saved);
      setResumed(true);
    } else {
      setDraft({ v: 1, clientId: crypto.randomUUID(), startedAt: new Date().toISOString(), exercises: initialExercises(exercises) });
    }
  }, [storageKey, exercises]);

  useEffect(() => {
    if (draft && !summary)
      draftStore.set(storageKey, { ...draft, title: planName, href: window.location.pathname + window.location.search });
  }, [draft, storageKey, summary, planName]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  useWakeLock(Boolean(draft) && !summary);

  // Fim do descanso: som + vibração, uma vez por timer.
  const remaining = timer ? (timer.endsAt - now) / 1000 : 0;
  useEffect(() => {
    if (timer && remaining <= 0 && beepedFor.current !== timer.endsAt) {
      beepedFor.current = timer.endsAt;
      beep();
      const id = setTimeout(() => setTimer(null), 3000);
      return () => clearTimeout(id);
    }
  }, [timer, remaining, beep]);

  const updateSet = (ei: number, si: number, patch: Partial<SetState>) =>
    setDraft((d) =>
      d && {
        ...d,
        exercises: d.exercises.map((ex, i) =>
          i !== ei ? ex : { ...ex, sets: ex.sets.map((s, j) => (j === si ? { ...s, ...patch } : s)) },
        ),
      },
    );
  const updateExercise = (ei: number, patch: Partial<ExerciseState>) =>
    setDraft((d) => d && { ...d, exercises: d.exercises.map((ex, i) => (i === ei ? { ...ex, ...patch } : ex)) });

  function markSet(ei: number, si: number, done: boolean) {
    unlock();
    const current = draft?.exercises[ei].sets[si].done;
    const next = current === done ? null : done;
    updateSet(ei, si, { done: next, clock: undefined });
    if (next === true) setEmptyWarn(false);
    const rest = draft?.exercises[ei].rest ?? 0;
    // Bi-set/tri-set: o descanso vem só depois do último exercício do grupo.
    if (next === true && rest > 0 && !exercises[ei].groupedNext && !backdate) {
      setTimer({ endsAt: Date.now() + rest * 1000, total: rest, exercise: ei });
    }
  }

  function addSet(ei: number) {
    const ex = draft!.exercises[ei];
    const last = ex.sets[ex.sets.length - 1];
    if (ex.sets.length >= 20) return;
    updateExercise(ei, { sets: [...ex.sets, { ...(last ?? { load: "", reps: "" }), done: null }] });
  }
  /** Aparelho ocupado: troca o exercício (séries recomeçam com o histórico do novo) ou desfaz. */
  function swapExercise(ei: number, opt: SwapOption | null, source: SwapSource = "regras") {
    const base = exercises[ei];
    const next = opt ? { ...base, equipment: opt.equipment, history: opt.history, suggestedLoad: null } : base;
    updateExercise(ei, { swap: opt ? { id: opt.equipment.id, source, option: opt } : undefined, sets: initialSets(next) });
  }

  function removeSet(ei: number) {
    const ex = draft!.exercises[ei];
    if (ex.sets.length <= 1) return;
    updateExercise(ei, { sets: ex.sets.slice(0, -1) });
  }

  // ─── Cronômetro do cardio ─────────────────────────────────────
  const setAt = (ei: number, si: number) => draft?.exercises[ei]?.sets[si];
  function startClock(ei: number, si: number) {
    unlock();
    const s = setAt(ei, si);
    const total = s?.clock?.total ?? Math.round(parseNum(s?.reps ?? "") * 60);
    if (!s || total <= 0) return;
    updateSet(ei, si, { clock: { total, endsAt: Date.now() + (s.clock?.left ?? total) * 1000 } });
  }
  function pauseClock(ei: number, si: number) {
    const c = setAt(ei, si)?.clock;
    if (c?.endsAt) updateSet(ei, si, { clock: { total: c.total, left: Math.max(0, (c.endsAt - Date.now()) / 1000) } });
  }
  /** Concluir antes do fim: grava o tempo que de fato foi feito. */
  function stopClock(ei: number, si: number) {
    const c = setAt(ei, si)?.clock;
    if (!c) return;
    const left = c.endsAt ? Math.max(0, (c.endsAt - Date.now()) / 1000) : (c.left ?? 0);
    const minutes = Math.max(0.1, Math.round((c.total - left) / 6) / 10);
    updateSet(ei, si, { clock: undefined, done: true, reps: fmtNum(minutes) });
  }
  // Fim do tempo: apita e marca a série como feita.
  useEffect(() => {
    draft?.exercises.forEach((ex, ei) =>
      ex.sets.forEach((s, si) => {
        if (s.clock?.endsAt && s.clock.endsAt <= now) {
          updateSet(ei, si, { clock: undefined, done: true });
          beep();
        }
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps -- confere a cada "tique" do relógio
  }, [now]);

  const stats = useMemo(() => {
    if (!draft) return { done: 0, total: 0, pending: 0, volume: 0 };
    const all = draft.exercises.flatMap((e) => e.sets);
    return {
      done: all.filter((s) => s.done === true).length,
      total: all.length,
      pending: all.filter((s) => s.done === null).length,
      volume: all.filter((s) => s.done).reduce((acc, s) => acc + parseNum(s.load) * parseNum(s.reps), 0),
    };
  }, [draft]);

  async function finish() {
    if (!draft) return;
    // Treino vazio não é salvo: marque o que fez ou descarte.
    if (stats.done === 0) {
      setEmptyWarn(true);
      return;
    }
    setEmptyWarn(false);
    if (stats.pending > 0 && stats.done > 0 && !confirm(`${stats.pending} série(s) sem marcação serão salvas como "não feita". Finalizar?`)) return;

    // Só cardio: a duração é o tempo do cardio. Treino esquecido: o horário informado.
    const flat = draft.exercises.flatMap((ex, i) => {
      const cardio = isCardioEx(effectiveExercise(exercises[i], ex));
      return ex.sets.map((st) => ({ cardio, done: st.done === true, minutes: cardio ? parseNum(st.reps) : 0 }));
    });
    const win = sessionWindow({
      startedAt: draft.startedAt,
      now: new Date().toISOString(),
      cardioOnlyMinutes: cardioOnlyMinutes(flat),
      backdate,
    });
    const payload: SessionPayload = {
      client_id: draft.clientId,
      student_id: studentId,
      plan_id: planId,
      plan_name: planName,
      kind,
      started_at: win.started_at,
      finished_at: win.finished_at,
      exercises: draft.exercises.map((ex, i) => ({
        equipment_id: effectiveExercise(exercises[i], ex).equipment.id,
        sets: ex.sets.map((s) => ({
          ...(isCardioEx(effectiveExercise(exercises[i], ex))
            ? {
                load_kg: 0,
                reps: Math.round(parseNum(s.reps)),
                done: s.done === true,
                duration_min: optNum(s.reps),
                distance_km: optNum(s.km),
                speed_kmh: optNum(s.speed),
                incline_pct: optNum(s.incline),
                level: s.level ? Math.round(parseNum(s.level)) : null,
              }
            : { load_kg: parseNum(s.load), reps: Math.round(parseNum(s.reps)), done: s.done === true }),
          ...(ex.swap && { replaced_equipment_id: exercises[i].equipment.id }),
        })),
      })),
    };
    const duration = (Date.parse(win.finished_at) - Date.parse(win.started_at)) / 1000;
    const base = {
      duration,
      doneSets: stats.done,
      volume: stats.volume,
      // Calorias: só para o próprio aluno (o peso é dele; o Personal pode não ter permissão de ver).
      calories: loggedByInstructor
        ? undefined
        : estimateCalories({
            weightKg,
            durationSec: duration,
            exercises: draft.exercises.map((ex, i) => {
              const eff = effectiveExercise(exercises[i], ex);
              return {
                name: eff.equipment.name,
                cardio: isCardioEx(eff),
                sets: ex.sets.map((st) => ({ done: st.done === true, minutes: optNum(st.reps), speedKmh: optNum(st.speed), inclinePct: optNum(st.incline) })),
              };
            }),
          }),
      needsWeight: !loggedByInstructor && weightKg === null,
    };

    setSaving(true);
    setError(null);
    try {
      const res = await saveSession(payload);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      draftStore.remove(storageKey);
      setTimer(null);
      setSummary({
        ...base,
        offline: false,
        sessionId: res.id,
        prs: res.prs.map((id) => exercises.find((e) => e.equipment.id === id)?.equipment.name ?? "").filter(Boolean),
      });
    } catch {
      // Sem internet: guarda no aparelho e sincroniza depois.
      outbox.add(payload);
      draftStore.remove(storageKey);
      setTimer(null);
      setSummary({ ...base, offline: true, prs: [] });
    } finally {
      setSaving(false);
    }
  }

  function discard() {
    if (!confirm("Descartar este treino? O que foi marcado será perdido.")) return;
    draftStore.remove(storageKey);
    window.location.href = backHref;
  }

  // Exercício da vez (primeiro com série por fazer): só nele a roleta abre sozinha.
  const currentExercise = draft ? draft.exercises.findIndex((e) => e.sets.some((x) => x.done === null)) : -1;

  if (summary) return <WorkoutSummary summary={summary} backHref={backHref} canRate={!loggedByInstructor} />;
  if (!draft) {
    return (
      <div className="flex justify-center py-20 text-muted">
        <Loader2 className="size-8 animate-spin" aria-label="Carregando treino" />
      </div>
    );
  }

  const elapsed = (now - Date.parse(draft.startedAt)) / 1000;

  return (
    <div className="pb-40">
      <div className="sticky top-0 z-10 -mx-4 mb-4 flex items-center gap-3 border-b border-border bg-background/95 px-4 py-3 backdrop-blur md:top-[57px]">
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-lg font-bold leading-tight">{planName}</p>
          <p className="text-xs text-muted">
            {backdate ? `📅 Treino de ${backdate.label}` : `⏱ ${clock(elapsed)}`} · {stats.done}/{stats.total} séries
            {loggedByInstructor && " · registro do instrutor"}
          </p>
        </div>
        {/* Água: só no treino ao vivo de quem está treinando (não no registro pelo Personal nem no treino esquecido). */}
        {!backdate && !loggedByInstructor && <WaterQuickAdd />}
        <Button onClick={finish} disabled={saving} size="sm">
          {saving ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
          Finalizar
        </Button>
      </div>

      {backdate && (
        <Alert kind="info" className="mb-4">
          Registrando um treino que já aconteceu ({backdate.label}, {backdate.minutes} min). Marque o que {loggedByInstructor ? "o aluno" : "você"} fez e finalize.
        </Alert>
      )}
      {resumed && (
        <Alert kind="info" className="mb-4">
          Treino retomado de onde você parou. 💪
        </Alert>
      )}
      {error && <Alert className="mb-4">{error}</Alert>}
      {emptyWarn && <EmptyWorkoutWarning onDiscard={discard} />}

      <ol className="space-y-4">
        {exercises.map((ex, ei) => (
          <ExerciseCard
            key={ex.equipment.id + ei}
            index={ei}
            exercise={effectiveExercise(ex, draft.exercises[ei])}
            original={ex}
            studentId={studentId}
            onSwap={(opt, source) => swapExercise(ei, opt, source)}
            state={draft.exercises[ei]}
            onSet={(si, patch) => updateSet(ei, si, patch)}
            onMark={(si, done) => markSet(ei, si, done)}
            onAdd={() => addSet(ei)}
            onRemove={() => removeSet(ei)}
            onRest={(rest) => updateExercise(ei, { rest })}
            onWarmup={(warmup) => updateExercise(ei, { warmup })}
            now={now}
            live={!backdate}
            onClock={(si, action) => (action === "start" ? startClock(ei, si) : action === "pause" ? pauseClock(ei, si) : stopClock(ei, si))}
            current={ei === currentExercise}
            onUseLoad={(load) =>
              updateExercise(ei, {
                sets: draft.exercises[ei].sets.map((s) => (s.done === null ? { ...s, load: fmtNum(load) } : s)),
              })
            }
          />
        ))}
      </ol>

      <div className="mt-8 flex flex-col gap-3">
        {emptyWarn && <EmptyWorkoutWarning onDiscard={discard} />}
        <Button size="lg" onClick={finish} disabled={saving}>
          {saving && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Finalizar treino
        </Button>
        <button type="button" onClick={discard} className="text-sm font-semibold text-muted hover:text-pitanga-600">
          Descartar treino
        </button>
      </div>

      {timer && (
        <RestTimer
          remaining={remaining}
          total={timer.total}
          label={exercises[timer.exercise]?.equipment.name}
          onAdjust={(delta) => setTimer((t) => t && { ...t, endsAt: Math.max(Date.now(), t.endsAt + delta * 1000), total: Math.max(1, t.total + delta) })}
          onSkip={() => setTimer(null)}
        />
      )}
    </div>
  );
}

function ExerciseCard({
  index,
  exercise,
  original,
  studentId,
  onSwap,
  state,
  onSet,
  onMark,
  onAdd,
  onRemove,
  onRest,
  onWarmup,
  onUseLoad,
  now,
  live,
  onClock,
  current,
}: {
  index: number;
  exercise: RunnerExercise;
  /** O exercício da ficha (antes de qualquer troca). */
  original: RunnerExercise;
  studentId: string;
  onSwap: (opt: SwapOption | null, source?: SwapSource) => void;
  state: ExerciseState;
  onSet: (si: number, patch: Partial<SetState>) => void;
  onMark: (si: number, done: boolean) => void;
  onAdd: () => void;
  onRemove: () => void;
  onRest: (rest: number) => void;
  onWarmup: (w: WarmupState) => void;
  onUseLoad: (load: number) => void;
  now: number;
  /** Treino acontecendo agora (no treino esquecido não há cronômetro). */
  live: boolean;
  onClock: (si: number, action: "start" | "pause" | "stop") => void;
  /** Exercício da vez: só nele a roleta abre sozinha. */
  current?: boolean;
}) {
  const src = equipmentImageSrc(exercise.equipment);
  const { last, best } = exercise.history;
  const technique = techniqueInfo(exercise.technique);
  const progression = suggestProgression({
    lastSets: last?.sets ?? null,
    targetSets: exercise.targetSets,
    repsMin: exercise.repsMin,
    repsMax: exercise.repsMax,
    cardio: exercise.equipment.muscle_group === "cardio",
  });
  const usingSuggestion = progression != null && state.sets.every((s) => s.done !== null || parseNum(s.load) === progression.to);
  const allDone = state.sets.every((s) => s.done !== null);
  const isCardio = exercise.equipment.muscle_group === "cardio";
  // Roleta aberta: segue a próxima série a fazer; a pessoa pode abrir outra ou fechar.
  const [wheelPick, setWheelPick] = useState<number | null | undefined>(undefined);
  const nextPending = state.sets.findIndex((s) => s.done === null);
  const wheelAt = wheelPick === undefined ? (current && nextPending >= 0 ? nextPending : null) : wheelPick;
  const step = loadStep(exercise.equipment.name);

  return (
    <li className={cn("rounded-3xl border bg-surface p-4 transition", allDone ? "border-bandeira-500/60" : "border-border")}>
      <div className="flex gap-3">
        {src ? (
          // eslint-disable-next-line @next/next/no-img-element -- imagem do equipamento
          <img src={src} alt={exercise.equipment.name} className="size-20 shrink-0 rounded-2xl bg-ipe-100 object-cover" />
        ) : (
          <span className="flex size-20 shrink-0 items-center justify-center rounded-2xl bg-anil-700/5 text-center text-xs font-semibold text-muted">
            {groupLabel(exercise.equipment.muscle_group)}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <p className="font-display text-lg font-bold leading-tight">
            <span className="text-bandeira-600 dark:text-bandeira-100">{index + 1}.</span> {exercise.equipment.name}
          </p>
          {last ? (
            <p className="mt-1 flex items-start gap-1 text-xs text-muted">
              <History className="mt-0.5 size-3.5 shrink-0" aria-hidden />
              <span>
                Última vez ({new Date(last.date).toLocaleDateString("pt-BR", { timeZone: "America/Sao_Paulo", day: "2-digit", month: "2-digit" })}):{" "}
                {isCardio
                  ? last.sets.map((s) => cardioSetLine({ minutes: s.minutes ?? s.reps, km: s.km ?? null, speed: s.speed ?? null, incline: s.incline ?? null, level: s.level ?? null })).join(" | ")
                  : last.sets.map((s) => `${fmtNum(s.load)}kg×${s.reps}`).join(", ")}
              </span>
            </p>
          ) : (
            <p className="mt-1 text-xs text-muted">Primeira vez nesse exercício 🚀</p>
          )}
          {best != null && !isCardio && (
            <p className="mt-0.5 flex items-center gap-1 text-xs text-muted">
              <Trophy className="size-3.5 text-ipe-600" aria-hidden /> Recorde: {formatKg(best)}
            </p>
          )}
        </div>
      </div>
      {exercise.equipment.demo && <DemoToggle key={exercise.equipment.id} demo={exercise.equipment.demo} name={exercise.equipment.name} />}

      <SwapBar original={original} studentId={studentId} state={state} onSwap={onSwap} />

      {(technique || !!exercise.groupedNext) && (
        <p className="mt-3 rounded-2xl border border-anil-700/20 px-3 py-2 text-sm">
          {technique && <strong className="mr-1">{technique.label}:</strong>}
          {technique?.hint}
          {!!exercise.groupedNext && (
            <span className="block text-xs font-semibold text-anil-700 dark:text-ipe-400">
              ↳ Sem descanso: siga direto para o próximo exercício.
            </span>
          )}
        </p>
      )}

      {progression && (
        <div className="mt-3 flex flex-wrap items-center gap-2 rounded-2xl bg-bandeira-50 px-3 py-2 text-sm dark:bg-bandeira-500/10">
          <TrendingUp className="size-4 shrink-0 text-bandeira-600 dark:text-bandeira-100" aria-hidden />
          <span className="min-w-0 flex-1">
            Você completou tudo com {formatKg(progression.from)} na última vez. Que tal <strong>{formatKg(progression.to)}</strong>?
          </span>
          {!usingSuggestion && (
            <button
              type="button"
              onClick={() => onUseLoad(progression.to)}
              className="rounded-xl bg-bandeira-500 px-3 py-1 text-xs font-bold text-white hover:bg-bandeira-600"
            >
              Usar {formatKg(progression.to)}
            </button>
          )}
        </div>
      )}

      {exercise.notes && (
        <p className="mt-3 rounded-2xl bg-ipe-100 px-3 py-2 text-sm text-anil-900 dark:bg-ipe-500/15 dark:text-ipe-400">
          💬 {exercise.notes}
        </p>
      )}

      {!isCardio && (
        <WarmupPanel
          key={exercise.equipment.id}
          name={exercise.equipment.name}
          loads={state.sets.map((s) => parseNum(s.load))}
          value={state.warmup}
          onChange={onWarmup}
        />
      )}

      {isCardio ? (
        <ul className="mt-3 space-y-2">
          {state.sets.map((s, si) => (
            <CardioSetRow
              key={si}
              index={si}
              set={s}
              unit={exercise.equipment.intensity_unit ?? "nivel"}
              onChange={(patch) => onSet(si, patch)}
              onMark={(done) => onMark(si, done)}
              now={now}
              live={live}
              onClock={(action) => onClock(si, action)}
            />
          ))}
        </ul>
      ) : (
      <div className="mt-3">
        <div className="grid grid-cols-[1.75rem_1fr_1fr_5.5rem] items-center gap-2 px-1 text-xs font-semibold text-muted">
          <span>#</span>
          <span>Carga (kg)</span>
          <span>{isCardio ? "Minutos" : "Reps"}</span>
          <span className="text-center">Feita?</span>
        </div>
        <ul className="mt-1 space-y-2">
          {state.sets.map((s, si) => (
            <li key={si}>
            <div
              className={cn(
                "grid grid-cols-[1.75rem_1fr_1fr_5.5rem] items-center gap-2 rounded-2xl p-1 transition",
                s.done === true && "bg-bandeira-50 dark:bg-bandeira-500/10",
                s.done === false && "bg-pitanga-100/60 dark:bg-pitanga-500/10",
                wheelAt === si && "ring-2 ring-bandeira-500/40",
              )}
            >
              <button
                type="button"
                onClick={() => setWheelPick(wheelAt === si ? null : si)}
                aria-expanded={wheelAt === si}
                aria-label={`Roleta de carga e repetições da série ${si + 1}`}
                className="rounded-lg py-2 text-center font-display font-bold text-muted hover:bg-border/50"
              >
                {si + 1}
              </button>
              <input
                inputMode="decimal"
                value={s.load}
                onChange={(e) => onSet(si, { load: e.target.value })}
                placeholder="0"
                aria-label={`Carga da série ${si + 1}`}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-center text-lg font-semibold outline-none focus:border-bandeira-500"
              />
              <input
                inputMode="numeric"
                value={s.reps}
                onChange={(e) => onSet(si, { reps: e.target.value })}
                placeholder="0"
                aria-label={`Repetições da série ${si + 1}`}
                className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-center text-lg font-semibold outline-none focus:border-bandeira-500"
              />
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => {
                    setWheelPick(undefined);
                    onMark(si, true);
                  }}
                  aria-pressed={s.done === true}
                  aria-label={`Série ${si + 1} feita`}
                  className={cn(
                    "flex h-11 flex-1 items-center justify-center rounded-xl border-2 transition",
                    s.done === true ? "border-bandeira-500 bg-bandeira-500 text-white" : "border-border text-muted",
                  )}
                >
                  <Check className="size-5" aria-hidden />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setWheelPick(undefined);
                    onMark(si, false);
                  }}
                  aria-pressed={s.done === false}
                  aria-label={`Série ${si + 1} não feita`}
                  className={cn(
                    "flex h-11 flex-1 items-center justify-center rounded-xl border-2 transition",
                    s.done === false ? "border-pitanga-500 bg-pitanga-500 text-white" : "border-border text-muted",
                  )}
                >
                  <X className="size-5" aria-hidden />
                </button>
              </div>
            </div>
            {wheelAt === si && (
              <SetWheels
                set={s}
                prev={last?.sets[si] ?? last?.sets[last.sets.length - 1] ?? null}
                step={step}
                target={exercise.repsMin != null ? `${exercise.repsMin}${exercise.repsMax && exercise.repsMax !== exercise.repsMin ? `–${exercise.repsMax}` : ""}` : null}
                onChange={(patch) => onSet(si, patch)}
              />
            )}
            </li>
          ))}
        </ul>
      </div>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          <button type="button" onClick={onRemove} disabled={state.sets.length <= 1} className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-sm font-semibold text-muted disabled:opacity-40">
            <Minus className="size-4" aria-hidden /> Série
          </button>
          <button type="button" onClick={onAdd} className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-sm font-semibold text-muted">
            <Plus className="size-4" aria-hidden /> Série
          </button>
        </div>
        <div className="flex items-center gap-1 text-sm">
          <Pause className="size-4 text-muted" aria-hidden />
          <span className="text-muted">Descanso</span>
          <button type="button" onClick={() => onRest(Math.max(0, state.rest - 15))} className="rounded-lg px-2 py-1 font-bold text-muted hover:bg-border/50" aria-label="Diminuir descanso">
            −
          </button>
          <span className="min-w-12 text-center font-semibold">{state.rest ? formatRest(state.rest) : "—"}</span>
          <button type="button" onClick={() => onRest(Math.min(900, state.rest + 15))} className="rounded-lg px-2 py-1 font-bold text-muted hover:bg-border/50" aria-label="Aumentar descanso">
            +
          </button>
        </div>
      </div>
    </li>
  );
}

function RestTimer({
  remaining,
  total,
  label,
  onAdjust,
  onSkip,
}: {
  remaining: number;
  total: number;
  label?: string;
  onAdjust: (delta: number) => void;
  onSkip: () => void;
}) {
  const ended = remaining <= 0;
  const pct = Math.min(100, Math.max(0, (1 - remaining / total) * 100));
  return (
    <div
      role="timer"
      aria-live="polite"
      className={cn(
        "fixed inset-x-0 bottom-0 z-40 border-t px-4 pb-[calc(env(safe-area-inset-bottom)+1rem)] pt-3 shadow-2xl",
        ended ? "border-bandeira-500 bg-bandeira-500 text-white" : "border-border bg-anil-700 text-white",
      )}
    >
      <div className="mx-auto max-w-3xl">
        <div className="mb-2 h-1.5 overflow-hidden rounded-full bg-white/20">
          <div className="h-full rounded-full bg-ipe-500 transition-[width] duration-200" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="text-xs uppercase tracking-wide text-white/70">{ended ? "Bora! Próxima série" : "Descanso"}</p>
            <p className="font-display text-4xl font-extrabold tabular-nums leading-none">{ended ? "0:00" : clock(Math.ceil(remaining))}</p>
            {label && <p className="truncate text-xs text-white/70">{label}</p>}
          </div>
          {!ended && (
            <>
              <button type="button" onClick={() => onAdjust(-15)} className="rounded-xl bg-white/15 px-3 py-2 font-bold" aria-label="Menos 15 segundos">
                −15
              </button>
              <button type="button" onClick={() => onAdjust(15)} className="rounded-xl bg-white/15 px-3 py-2 font-bold" aria-label="Mais 15 segundos">
                +15
              </button>
            </>
          )}
          <button type="button" onClick={onSkip} className="rounded-xl bg-ipe-500 px-3 py-2 font-bold text-anil-900" aria-label={ended ? "Fechar" : "Pular descanso"}>
            {ended ? <X className="size-5" aria-hidden /> : <SkipForward className="size-5" aria-hidden />}
          </button>
        </div>
      </div>
    </div>
  );
}

/** Calorias estimadas no fim do treino (cartão em destaque). `soft`: no dia de recorde, fundo claro para não ficar dois blocos amarelos seguidos. */
function CaloriesCard({ calories, soft }: { calories: CalorieEstimate; soft: boolean }) {
  return (
    <div className={cn("rounded-3xl p-4 text-left", soft ? "border border-border bg-surface" : "bg-ipe-500 text-anil-900")}>
      <div className="flex items-center gap-3">
        <span className={cn("flex size-12 shrink-0 items-center justify-center rounded-2xl", soft ? "bg-ipe-500 text-anil-900" : "bg-anil-900/10")}>
          <Flame className="size-7" aria-hidden />
        </span>
        <p className="min-w-0 font-display leading-none">
          <span className="text-4xl font-extrabold tabular-nums">{caloriesLabel(calories.kcal)}</span>{" "}
          <span className="text-lg font-bold">kcal ativas</span>
        </p>
      </div>
      <p className={cn("mt-2 text-xs", soft ? "text-muted" : "text-anil-900/80")}>Estimativa pelo seu peso e pelo tempo de treino</p>
      {calories.walkMin > 0 && (
        <p className={cn("mt-3 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold", soft ? "bg-ipe-100 text-anil-900" : "bg-anil-900/10")}>
          <Footprints className="size-4" aria-hidden /> Esforço de ≈ {calories.walkMin} min de caminhada
        </p>
      )}
    </div>
  );
}

/** Sem peso registrado: no lugar das calorias, o convite para registrar. */
function NeedsWeightCard() {
  return (
    <div className="rounded-3xl border-2 border-dashed border-ipe-500 bg-surface p-4 text-left">
      <div className="flex items-start gap-3">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-ipe-500 text-anil-900">
          <Flame className="size-7" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="font-display text-lg font-bold leading-tight">Registre seu peso para ver as calorias</p>
          <p className="mt-1 text-xs text-muted">A gente usa só para estimar o gasto do treino.</p>
        </div>
      </div>
      <Link
        href="/aluno/peso"
        className="mt-3 flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-2xl bg-anil-700 px-4 font-semibold text-white transition-colors duration-200 hover:bg-anil-900 dark:bg-ipe-500 dark:text-anil-900 dark:hover:bg-ipe-400"
      >
        <Scale className="size-4" aria-hidden /> Registrar peso
      </Link>
    </div>
  );
}

function WorkoutSummary({ summary, backHref, canRate }: { summary: Summary; backHref: string; canRate: boolean }) {
  return (
    <div className="space-y-5 py-6 text-center">
      <p className="text-6xl" aria-hidden>
        {summary.prs.length ? "🏆" : "✅"}
      </p>
      <h1 className="font-display text-4xl font-extrabold">Tá pago!</h1>
      {summary.offline ? (
        <Alert kind="info" className="text-left">
          <span className="inline-flex items-center gap-1 font-semibold">
            <CloudOff className="size-4" aria-hidden /> Sem internet agora.
          </span>{" "}
          O treino ficou salvo no aparelho e será enviado automaticamente quando a conexão voltar.
        </Alert>
      ) : (
        <p className="text-muted">Treino salvo. Mandou bem!</p>
      )}
      <div className="grid grid-cols-3 gap-3">
        {[
          { label: "Duração", value: clock(summary.duration) },
          { label: "Séries feitas", value: String(summary.doneSets) },
          { label: "Volume", value: `${fmtNum(Math.round(summary.volume))} kg` },
        ].map((s) => (
          <div key={s.label} className="rounded-3xl border border-border bg-surface p-3">
            <p className="font-display text-xl font-extrabold">{s.value}</p>
            <p className="text-xs text-muted">{s.label}</p>
          </div>
        ))}
      </div>
      {summary.calories ? (
        <CaloriesCard calories={summary.calories} soft={summary.prs.length > 0} />
      ) : summary.needsWeight ? (
        <NeedsWeightCard />
      ) : null}
      {summary.prs.length > 0 && (
        <div className="rounded-3xl bg-ipe-500 p-4 text-left text-anil-900">
          <p className="flex items-center gap-2 font-display text-lg font-bold">
            <Trophy className="size-5" aria-hidden /> Novo recorde pessoal!
          </p>
          <ul className="mt-1 list-disc pl-6 text-sm">
            {summary.prs.map((n) => (
              <li key={n}>{n}</li>
            ))}
          </ul>
        </div>
      )}
      {canRate && summary.sessionId && <SessionRating sessionId={summary.sessionId} />}
      <Link href={backHref} className="block rounded-2xl bg-bandeira-500 py-4 font-display text-lg font-bold text-white hover:bg-bandeira-600">
        Voltar
      </Link>
    </div>
  );
}

const cardioInput =
  "w-full rounded-xl border border-border bg-background px-3 py-2.5 text-center text-lg font-semibold outline-none focus:border-bandeira-500";

/** Uma série de cardio: tempo, distância e a intensidade do painel do aparelho. */
function CardioSetRow({
  index,
  set,
  unit,
  onChange,
  onMark,
  now,
  live,
  onClock,
}: {
  index: number;
  set: SetState;
  unit: IntensityUnit;
  onChange: (patch: Partial<SetState>) => void;
  onMark: (done: boolean) => void;
  now: number;
  live: boolean;
  onClock: (action: "start" | "pause" | "stop") => void;
}) {
  const planned = Math.round(parseNum(set.reps) * 60);
  const c = set.clock;
  const left = c ? (c.endsAt ? Math.max(0, (c.endsAt - now) / 1000) : (c.left ?? c.total)) : planned;
  const fields: { key: "reps" | "km" | "speed" | "incline" | "level"; label: string; mode: "decimal" | "numeric" }[] = [
    { key: "reps", label: "Tempo (min)", mode: "decimal" },
    { key: "km", label: "Distância (km)", mode: "decimal" },
    ...(unit === "velocidade"
      ? ([
          { key: "speed", label: "Velocidade (km/h)", mode: "decimal" },
          { key: "incline", label: "Inclinação (%)", mode: "decimal" },
        ] as const)
      : ([{ key: "level", label: "Nível", mode: "numeric" }] as const)),
  ];
  return (
    <li
      className={cn(
        "rounded-2xl border border-border p-2 transition",
        set.done === true && "border-bandeira-500/60 bg-bandeira-50 dark:bg-bandeira-500/10",
        set.done === false && "bg-pitanga-100/60 dark:bg-pitanga-500/10",
      )}
    >
      <div className="grid grid-cols-2 gap-2">
        {fields.map((f) => (
          <label key={f.key} className="text-xs font-semibold text-muted">
            {f.label}
            <input
              inputMode={f.mode}
              value={set[f.key] ?? ""}
              onChange={(e) => onChange({ [f.key]: e.target.value })}
              disabled={f.key === "reps" && !!c}
              placeholder="—"
              aria-label={`${f.label} da série ${index + 1}`}
              className={cn(cardioInput, "mt-1 text-foreground")}
            />
          </label>
        ))}
      </div>
      {live && set.done === null && planned > 0 && (
        <div
          role="timer"
          aria-label={`Cronômetro do cardio, série ${index + 1}`}
          className={cn(
            "mt-2 flex items-center gap-2 rounded-2xl p-2",
            c?.endsAt ? "bg-anil-700 text-white" : "bg-anil-700/5 dark:bg-white/5",
          )}
        >
          <span className="min-w-0 flex-1 pl-1">
            <span className={cn("block text-[11px] font-semibold", c?.endsAt ? "text-white/80" : "text-muted")}>
              {c ? (c.endsAt ? "Faltam" : "Pausado") : "Cronômetro"}
            </span>
            <span className="font-display text-3xl font-extrabold tabular-nums leading-none">{clock(left)}</span>
          </span>
          {c?.endsAt ? (
            <button type="button" onClick={() => onClock("pause")} className="flex h-11 items-center gap-1 rounded-xl bg-white/15 px-3 text-sm font-bold">
              <Pause className="size-4" aria-hidden /> Pausar
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onClock("start")}
              className="flex h-11 items-center gap-1 rounded-xl bg-bandeira-500 px-3 text-sm font-bold text-white hover:bg-bandeira-600"
            >
              <Play className="size-4 fill-current" aria-hidden /> {c ? "Retomar" : "Iniciar"}
            </button>
          )}
          {c && (
            <button
              type="button"
              onClick={() => onClock("stop")}
              className={cn("flex h-11 items-center gap-1 rounded-xl px-3 text-sm font-bold", c.endsAt ? "bg-ipe-500 text-anil-900" : "border-2 border-border")}
            >
              <Check className="size-4" aria-hidden /> Concluir
            </button>
          )}
        </div>
      )}
      <div className="mt-2 flex gap-2">
        <button
          type="button"
          onClick={() => onMark(true)}
          aria-pressed={set.done === true}
          aria-label={`Série ${index + 1} feita`}
          className={cn(
            "flex h-11 flex-1 items-center justify-center gap-1 rounded-xl border-2 text-sm font-bold transition",
            set.done === true ? "border-bandeira-500 bg-bandeira-500 text-white" : "border-border text-muted",
          )}
        >
          <Check className="size-5" aria-hidden /> Feito
        </button>
        <button
          type="button"
          onClick={() => onMark(false)}
          aria-pressed={set.done === false}
          aria-label={`Série ${index + 1} não feita`}
          className={cn(
            "flex h-11 flex-1 items-center justify-center gap-1 rounded-xl border-2 text-sm font-bold transition",
            set.done === false ? "border-pitanga-500 bg-pitanga-500 text-white" : "border-border text-muted",
          )}
        >
          <X className="size-5" aria-hidden /> Não fiz
        </button>
      </div>
    </li>
  );
}

const fmtKg = (n: number) => `${fmtNum(n)} kg`;

/**
 * Antes de cada exercício: até 2 séries de aquecimento (opcionais, não entram no registro).
 */
function WarmupPanel({ name, loads, value, onChange }: { name: string; loads: number[]; value?: WarmupState; onChange: (w: WarmupState) => void }) {
  const bar = guessBar(name);
  const status = value?.status ?? "aberto";
  const done = value?.done ?? [];
  const setStatus = (s: WarmupState["status"]) => onChange({ status: s, done });
  const work = Math.max(0, ...loads);
  const sets = warmupSets(work, bar);
  // Sem aquecimento sugerido (carga leve), não mostra nada.
  if (!sets.length) return null;

  function toggle(i: number) {
    const next = sets.map((_, k) => (k === i ? !done[k] : !!done[k]));
    onChange({ status: next.every(Boolean) ? "feito" : "aberto", done: next });
  }

  const open = status === "aberto";
  return (
    <div className="mt-3 rounded-2xl border border-dashed border-ipe-500/70 bg-ipe-100/40 p-3 text-sm dark:bg-ipe-500/10">
      {open ? (
        <>
          <div className="mb-2 flex items-center justify-between gap-2">
            <p className="font-bold">🔥 Aquecimento <span className="font-normal text-muted">(opcional)</span></p>
            <button type="button" onClick={() => setStatus("pulado")} className="rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-border/50">
              Pular
            </button>
          </div>
          <ul className="space-y-1.5">
            {sets.map((w, i) => (
              <li key={i} className="flex items-center gap-2">
                <span className="w-5 text-center font-display font-bold text-muted">{i + 1}</span>
                <span className="flex-1 font-semibold">
                  {fmtKg(w.load)} × {w.reps}
                </span>
                <button
                  type="button"
                  onClick={() => toggle(i)}
                  aria-pressed={!!done[i]}
                  aria-label={`Aquecimento ${i + 1} feito`}
                  className={cn(
                    "flex h-9 w-12 items-center justify-center rounded-xl border-2 transition",
                    done[i] ? "border-bandeira-500 bg-bandeira-500 text-white" : "border-border text-muted",
                  )}
                >
                  <Check className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <div className="flex items-center justify-between gap-2">
          <p className="text-muted">
            {status === "feito" ? "🔥 Aquecimento feito ✓" : "🔥 Aquecimento pulado"}
          </p>
          <button
            type="button"
            onClick={() => onChange({ status: "aberto", done })}
            className="rounded-lg px-2 py-1 text-xs font-semibold text-muted hover:bg-border/50"
          >
            Mostrar
          </button>
        </div>
      )}
    </div>
  );
}

const SOURCE_LABEL: Record<SwapSource, string> = {
  personal: "Indicado pelo seu Personal",
  ia: "Sugestão da IA",
  regras: "Exercícios parecidos do mesmo grupo",
  escolha: "Escolhido por você",
};

/**
 * "Aparelho ocupado?": só aparece antes de marcar alguma série. Se o Personal indicou um substituto,
 * mostra só ele; senão a IA escolhe 1–2 parecidos entre os candidatos (sem IA/sem internet: os 2 primeiros).
 */
function SwapBar({
  original,
  studentId,
  state,
  onSwap,
}: {
  original: RunnerExercise;
  studentId: string;
  state: ExerciseState;
  onSwap: (opt: SwapOption | null, source?: SwapSource) => void;
}) {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [picks, setPicks] = useState<{ options: SwapOption[]; source: SwapSource; reason: string | null } | null>(null);
  const [catalog, setCatalog] = useState<CatalogItem[] | null>(null);
  const [choosing, setChoosing] = useState(false);
  const [busy, setBusy] = useState<"catalog" | "pick" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const started = state.sets.some((x) => x.done !== null);

  if (state.swap) {
    return (
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-anil-700/5 px-3 py-2 text-sm dark:bg-white/5">
        <span>
          🔁 No lugar de <strong>{original.equipment.name}</strong>
          {state.swap.source === "escolha" ? " (escolhido por você)" : " (aparelho ocupado)"}
        </span>
        {!started && (
          <button type="button" onClick={() => onSwap(null)} className="text-xs font-semibold text-muted hover:text-foreground">
            Desfazer
          </button>
        )}
      </div>
    );
  }
  if (started) return null;

  async function openPanel() {
    setOpen(true);
    if (picks) return;
    if (original.substitute) return setPicks({ options: [original.substitute], source: "personal", reason: null });
    const alts = original.alternatives ?? [];
    const fallback = { options: alts.slice(0, 2), source: "regras" as SwapSource, reason: null };
    if (!alts.length) return setPicks(fallback);
    setLoading(true);
    try {
      const r = await suggestSubstitutes({
        studentId,
        original: { id: original.equipment.id, name: original.equipment.name, muscle_group: original.equipment.muscle_group },
        candidates: alts.map((o) => ({ id: o.equipment.id, name: o.equipment.name, muscle_group: o.equipment.muscle_group })),
      });
      const options = r.ids.map((id) => alts.find((o) => o.equipment.id === id)).filter((o): o is SwapOption => !!o);
      setPicks(options.length ? { options, source: "ia", reason: r.reason } : fallback);
    } catch {
      setPicks(fallback); // sem internet: usa os candidatos por regra
    } finally {
      setLoading(false);
    }
  }

  /** "Escolher outro exercício": abre o catálogo inteiro. */
  async function chooseOther() {
    setError(null);
    if (!catalog) {
      setBusy("catalog");
      try {
        setCatalog((await swapCatalog(studentId)).filter((c) => c.id !== original.equipment.id));
      } catch {
        setBusy(null);
        return setError("Sem internet para abrir o catálogo. Tente de novo.");
      }
      setBusy(null);
    }
    setChoosing(true);
  }
  async function pick(item: CatalogItem) {
    setChoosing(false);
    setBusy("pick");
    setError(null);
    try {
      const opt = await swapOptionFor(studentId, item.id);
      if (opt) onSwap(opt, "escolha");
      else setError("Não foi possível usar esse exercício.");
    } catch {
      setError("Sem internet para trocar agora. Tente de novo.");
    } finally {
      setBusy(null);
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={openPanel}
        className="mt-3 inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-muted hover:border-bandeira-500 hover:text-foreground"
      >
        🔁 Trocar exercício
      </button>
    );
  }
  return (
    <div className="mt-3 rounded-2xl border border-anil-700/30 p-3 text-sm">
      <div className="mb-2 flex items-center justify-between gap-2">
        <p className="font-bold">🔁 Trocar por</p>
        <button type="button" onClick={() => setOpen(false)} className="text-xs font-semibold text-muted hover:text-foreground">
          Fechar
        </button>
      </div>
      {loading || !picks ? (
        <p className="flex items-center gap-2 text-muted">
          <Loader2 className="size-4 animate-spin" aria-hidden /> Buscando exercícios parecidos…
        </p>
      ) : (
        <>
          {picks.options.length > 0 && (
            <>
              <p className="mb-2 text-xs text-muted">
                {SOURCE_LABEL[picks.source]}
                {picks.reason && ` · ${picks.reason}`}
              </p>
              <ul className="space-y-2">
                {picks.options.map((o) => (
                  <li key={o.equipment.id} className="flex items-center gap-2">
                    <span className="min-w-0 flex-1">
                      <span className="block font-semibold leading-tight">{o.equipment.name}</span>
                      {o.history.last && (
                        <span className="text-xs text-muted">
                          Última vez: {o.history.last.sets.map((x) => `${fmtNum(x.load)}kg×${x.reps}`).slice(0, 3).join(", ")}
                        </span>
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => onSwap(o, picks.source)}
                      className="rounded-xl bg-bandeira-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-bandeira-600"
                    >
                      Trocar
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          <button
            type="button"
            onClick={chooseOther}
            disabled={!!busy}
            className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-border py-2 text-xs font-semibold text-muted hover:border-bandeira-500 hover:text-foreground disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
            {busy === "pick" ? "Trocando…" : "Escolher outro exercício do catálogo"}
          </button>
          {error && <p className="mt-2 text-xs font-semibold text-pitanga-600">{error}</p>}
        </>
      )}
      {choosing && catalog && (
        <ExercisePicker catalog={catalog} selectedIds={[]} multiple={false} onPick={pick} onClose={() => setChoosing(false)} />
      )}
    </div>
  );
}

/** Roleta da série aberta: carga (passo do equipamento) e repetições, como nos apps de academia. */
function SetWheels({
  set,
  prev,
  step,
  target,
  onChange,
}: {
  set: SetState;
  prev: { load: number; reps: number | null } | null;
  step: number;
  target: string | null;
  onChange: (patch: Partial<SetState>) => void;
}) {
  const load = set.load.trim() === "" ? null : parseNum(set.load);
  const reps = set.reps.trim() === "" ? null : Number.parseInt(set.reps, 10);
  return (
    <div className="mt-1 rounded-2xl border border-border bg-background/60 p-2">
      <div className="grid grid-cols-2 gap-2">
        <WheelPicker label="Carga em kg" unit="kg" options={loadOptions(load, step)} value={load} onChange={(v) => onChange({ load: fmtNum(v) })} />
        <WheelPicker label="Repetições" unit="reps" options={repsOptions(reps)} value={reps} onChange={(v) => onChange({ reps: String(v) })} />
      </div>
      <p className="mt-1 text-center text-xs text-muted">
        {prev ? `Última: ${fmtNum(prev.load)} kg × ${prev.reps ?? "—"}` : "Primeira vez"}
        {target ? ` · meta ${target}` : ""} · ± {String(step).replace(".", ",")} kg
      </p>
    </div>
  );
}

/** "▶ Ver execução": GIF ou vídeo curto aprovado pelo admin, aberto só quando o aluno pede. */
function DemoToggle({ demo, name }: { demo: { url: string; kind: "gif" | "video" }; name: string }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="mt-3">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex items-center gap-1 rounded-xl border border-border px-3 py-1.5 text-xs font-semibold text-muted hover:border-bandeira-500 hover:text-foreground"
      >
        {open ? "Fechar execução" : "▶ Ver execução"}
      </button>
      {open && (
        <div className="mt-2 max-w-sm">
          <MediaPreview url={demo.url} kind={demo.kind} alt={`Execução de ${name}`} />
        </div>
      )}
    </div>
  );
}
