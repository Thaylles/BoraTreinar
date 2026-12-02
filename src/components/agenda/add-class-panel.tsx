"use client";

import { useState } from "react";
import { CalendarPlus, Repeat } from "lucide-react";
import { ScheduleForm } from "./schedule-form";
import { cn } from "@/lib/cn";

type Kind = "semanal" | "unica";

/**
 * "Agendar aula" com dois caminhos claros: aula que se repete toda semana ou
 * aula única (uma vez só, não repete). O formulário abre já no tipo escolhido.
 */
export function AddClassPanel({
  title,
  studentId,
  students,
  today,
  date,
}: {
  title?: string;
  studentId?: string;
  students?: { id: string; full_name: string }[];
  today: string;
  date?: string;
}) {
  const [kind, setKind] = useState<Kind | null>(null);
  const button = (k: Kind, label: string, sub: string, Icon: typeof Repeat) => (
    <button
      type="button"
      onClick={() => setKind(kind === k ? null : k)}
      aria-pressed={kind === k}
      className={cn(
        "flex flex-1 items-center gap-2 rounded-2xl border-2 px-3 py-2.5 text-left transition",
        kind === k ? "border-bandeira-500 bg-bandeira-50 dark:bg-bandeira-500/10" : "border-border hover:border-bandeira-500",
      )}
    >
      <Icon className="size-5 shrink-0 text-bandeira-600 dark:text-bandeira-100" aria-hidden />
      <span>
        <span className="block font-display font-bold leading-tight">{label}</span>
        <span className="block text-xs text-muted">{sub}</span>
      </span>
    </button>
  );
  return (
    <div className="rounded-3xl border border-border bg-surface p-4">
      <p className="mb-3 font-display font-bold">{title ?? "Agendar aula"}</p>
      <div className="flex flex-col gap-2 sm:flex-row">
        {button("unica", "Aula única", "Uma vez só, não se repete", CalendarPlus)}
        {button("semanal", "Aula semanal", "Repete toda semana", Repeat)}
      </div>
      {kind && (
        <div className="mt-4">
          <ScheduleForm key={`${kind}-${date ?? ""}`} studentId={studentId} students={students} today={today} date={date} defaultKind={kind} />
        </div>
      )}
    </div>
  );
}
