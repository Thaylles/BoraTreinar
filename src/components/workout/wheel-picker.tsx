"use client";

import { useEffect, useRef } from "react";
import { nearestIndex } from "@/lib/wheel";
import { cn } from "@/lib/cn";

const ROW = 44; // alvo de toque mínimo (MASTER)
const VISIBLE = 3;
const PAD = (VISIBLE - 1) / 2;

/**
 * Roleta vertical (estilo seletor do celular): arraste ou toque num valor.
 * O valor do meio é o escolhido; muda quando a rolagem para.
 */
export function WheelPicker({
  options,
  value,
  onChange,
  label,
  unit,
  format = (n) => String(n).replace(".", ","),
}: {
  options: number[];
  value: number | null;
  onChange: (v: number) => void;
  label: string;
  /** Unidade mostrada na faixa do valor escolhido (ex.: "kg"). */
  unit?: string;
  format?: (n: number) => string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const selected = nearestIndex(options, value);

  // Posiciona no valor atual ao abrir (e quando ele muda por fora, ex.: digitado).
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const target = selected * ROW;
    if (Math.abs(el.scrollTop - target) > ROW / 2) el.scrollTop = target;
  }, [selected]);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  function settle() {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const el = ref.current;
      if (!el) return;
      const i = Math.max(0, Math.min(options.length - 1, Math.round(el.scrollTop / ROW)));
      if (options[i] !== value) onChange(options[i]);
    }, 120);
  }

  return (
    <div className="relative" style={{ height: ROW * VISIBLE }}>
      <div aria-hidden className="pointer-events-none absolute inset-x-1 rounded-xl border border-bandeira-500/50 bg-bandeira-500/10" style={{ top: ROW * PAD, height: ROW }} />
      {unit && <span aria-hidden className="pointer-events-none absolute right-3 text-xs font-semibold uppercase tracking-wider text-muted" style={{ top: ROW * PAD, lineHeight: `${ROW}px` }}>{unit}</span>}
      <div
        ref={ref}
        role="listbox"
        aria-label={label}
        tabIndex={0}
        onScroll={settle}
        onKeyDown={(e) => {
          if (e.key !== "ArrowUp" && e.key !== "ArrowDown") return;
          e.preventDefault();
          const i = Math.max(0, Math.min(options.length - 1, selected + (e.key === "ArrowUp" ? -1 : 1)));
          onChange(options[i]);
        }}
        className="h-full snap-y snap-mandatory overflow-y-auto overscroll-contain outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
        style={{ paddingBlock: ROW * PAD, maskImage: "linear-gradient(transparent, #000 15%, #000 85%, transparent)" }}
      >
        {options.map((o, i) => (
          <button
            key={o}
            type="button"
            role="option"
            aria-selected={i === selected}
            tabIndex={-1}
            onClick={() => {
              ref.current?.scrollTo({ top: i * ROW, behavior: "smooth" });
              onChange(o);
            }}
            className={cn(
              "block w-full snap-center text-center font-display tabular-nums transition",
              i === selected ? "text-lg font-extrabold text-foreground" : Math.abs(i - selected) === 1 ? "text-sm font-semibold text-muted" : "text-sm text-muted/60",
            )}
            style={{ height: ROW, lineHeight: `${ROW}px` }}
          >
            {format(o)}
          </button>
        ))}
      </div>
    </div>
  );
}
