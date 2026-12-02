"use client";

import { useEffect, useRef } from "react";
import { nearestIndex } from "@/lib/wheel";
import { cn } from "@/lib/cn";

const ROW = 40;
const VISIBLE = 5;

/**
 * Roleta vertical (estilo seletor do celular): arraste ou toque num valor.
 * O valor do meio é o escolhido; muda quando a rolagem para.
 */
export function WheelPicker({
  options,
  value,
  onChange,
  label,
  format = (n) => String(n).replace(".", ","),
}: {
  options: number[];
  value: number | null;
  onChange: (v: number) => void;
  label: string;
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
      <div aria-hidden className="pointer-events-none absolute inset-x-1 rounded-xl border border-bandeira-500/50 bg-bandeira-500/10" style={{ top: ROW * 2, height: ROW }} />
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
        style={{ paddingBlock: ROW * 2, maskImage: "linear-gradient(transparent, #000 30%, #000 70%, transparent)" }}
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
              i === selected ? "text-2xl font-extrabold text-foreground" : Math.abs(i - selected) === 1 ? "text-lg font-semibold text-muted" : "text-base text-muted/60",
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
