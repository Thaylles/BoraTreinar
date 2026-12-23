"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Pause, Play, Share2, X } from "lucide-react";
import { RETRO_THEMES, retroNumber, type Retro, type RetroSlide } from "@/lib/retro";
import { drawRetroSlide } from "./draw";

const DURATION = 7000;

function useCountUp(target: number | undefined, active: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (target == null || !active) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) {
      setN(target);
      return;
    }
    let raf = 0;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min(1, (now - t0) / 1400);
      const eased = 1 - Math.pow(1 - p, 4);
      setN(p < 1 ? (Number.isInteger(target) ? Math.round(target * eased) : target * eased) : target);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    setN(0);
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, active]);
  return n;
}

const CONFETTI = Array.from({ length: 26 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: (i * 0.23) % 3,
  dur: 3.2 + ((i * 13) % 10) / 4,
  color: ["#ffc72c", "#009c3b", "#1a3f99", "#ffffff"][i % 4],
  size: 8 + (i % 3) * 4,
  round: i % 3 === 0,
}));

function Confetti() {
  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
      {CONFETTI.map((c, i) => (
        <span
          key={i}
          className="retro-confetti absolute top-0"
          style={{
            left: `${c.left}%`,
            width: c.size,
            height: c.round ? c.size : c.size * 1.8,
            borderRadius: c.round ? 999 : 2,
            background: c.color,
            animationDelay: `${c.delay}s`,
            animationDuration: `${c.dur}s`,
          }}
        />
      ))}
    </div>
  );
}

function Visual({ slide, theme }: { slide: RetroSlide; theme: (typeof RETRO_THEMES)[keyof typeof RETRO_THEMES] }) {
  const v = slide.visual;
  if (!v) return null;
  if (v.kind === "emoji")
    return (
      <div className="retro-pop flex justify-center" style={{ animationDelay: "0.5s" }}>
        <span className="retro-bounce inline-block text-[128px] leading-none" aria-hidden>
          {v.emoji}
        </span>
      </div>
    );
  if (v.kind === "stack") {
    const shown = Math.min(v.count, 24);
    return (
      <div aria-hidden>
        <div className="flex flex-wrap gap-1.5">
          {Array.from({ length: shown }, (_, i) => (
            <span key={i} className="retro-pop text-[38px] leading-none" style={{ animationDelay: `${0.5 + i * 0.05}s` }}>
              {v.emoji}
            </span>
          ))}
        </div>
        {v.count > shown && (
          <p className="retro-up mt-2 font-display text-2xl font-extrabold" style={{ color: theme.accent, animationDelay: `${0.6 + shown * 0.05}s` }}>
            × {retroNumber(v.count)}
          </p>
        )}
      </div>
    );
  }
  if (v.kind === "bars") {
    const hi = Math.max(1, ...v.values);
    return (
      <div aria-hidden className="flex h-44 items-end gap-1.5">
        {v.values.map((val, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            <div
              className="retro-grow w-full rounded-md"
              style={{
                height: `${Math.max(4, (val / hi) * 100)}%`,
                background: i === v.highlight ? theme.accent : theme.text,
                opacity: i === v.highlight ? 1 : 0.25,
                animationDelay: `${0.4 + i * 0.06}s`,
              }}
            />
            <span className="text-[11px] font-bold" style={{ color: theme.soft }}>
              {v.labels[i]}
            </span>
          </div>
        ))}
      </div>
    );
  }
  const summary = v.kind === "summary";
  return (
    <ul className={summary ? "grid grid-cols-2 gap-2" : "space-y-2"}>
      {v.items.map((it, i) => (
        <li
          key={it.label}
          className={`${summary ? "retro-pop" : "retro-slide"} rounded-2xl px-4 py-3`}
          style={{ background: `color-mix(in srgb, ${theme.text} 14%, transparent)`, animationDelay: `${0.5 + i * 0.12}s` }}
        >
          {summary ? (
            <>
              <p className="font-display text-2xl font-extrabold leading-tight" style={{ color: theme.accent }}>
                {it.value}
              </p>
              <p className="text-xs font-semibold">{it.label}</p>
            </>
          ) : (
            <p className="flex items-center justify-between gap-3 text-sm font-bold">
              <span className="truncate">{it.label}</span>
              <span className="shrink-0 font-display" style={{ color: theme.accent }}>
                {it.value}
              </span>
            </p>
          )}
        </li>
      ))}
    </ul>
  );
}

function Slide({ slide, active }: { slide: RetroSlide; active: boolean }) {
  const t = RETRO_THEMES[slide.theme];
  const n = useCountUp(slide.value, active);
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(160deg, ${t.from}, ${t.to})`, color: t.text }}>
      <div aria-hidden className="retro-float absolute -right-16 top-16 size-64 rounded-full opacity-25" style={{ background: t.blob }} />
      <div aria-hidden className="retro-float absolute -bottom-10 -left-16 size-52 rounded-full opacity-20" style={{ background: t.blob, animationDelay: "-3s" }} />
      <div aria-hidden className="retro-spin absolute -right-10 bottom-40 size-40 rounded-full border-[14px] border-dashed opacity-20" style={{ borderColor: t.accent }} />
      {slide.theme === "festa" && <Confetti />}

      <div key={active ? "on" : "off"} className="relative flex h-full flex-col px-7 pb-28 pt-20">
        <p className="retro-up text-xl font-bold leading-snug" style={{ color: t.soft }}>
          {slide.lead}
        </p>
        {slide.value != null ? (
          <div className="retro-pop mt-2" style={{ animationDelay: "0.15s" }}>
            <p className="font-display text-[clamp(64px,23vw,112px)] font-extrabold leading-none tabular-nums" style={{ color: t.accent }}>
              {retroNumber(n)}
            </p>
            {slide.unit && <p className="mt-1 font-display text-4xl font-extrabold leading-tight">{slide.unit}</p>}
          </div>
        ) : (
          slide.title && (
            <p
              className={`retro-pop mt-2 font-display font-extrabold leading-[1.02] ${slide.title.length <= 5 ? "text-[clamp(72px,26vw,128px)]" : slide.title.length <= 10 ? "text-[clamp(52px,17vw,84px)]" : "text-[clamp(40px,13vw,64px)]"}`}
              style={{ color: t.accent, animationDelay: "0.15s" }}
            >
              {slide.title}
            </p>
          )
        )}
        <p className="retro-up mt-5 text-xl font-medium leading-snug" style={{ animationDelay: "0.9s" }}>
          {slide.quip}
        </p>
        <div className="mt-auto pt-6">{active && <Visual slide={slide} theme={t} />}</div>
      </div>
    </div>
  );
}

export function RetroStories({ retro, exitHref }: { retro: Retro; exitHref: string }) {
  const router = useRouter();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const bar = useRef<HTMLDivElement>(null);
  const elapsed = useRef(0);
  const holdTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const held = useRef(false);
  const last = retro.slides.length - 1;
  const slide = retro.slides[i];

  const go = useCallback(
    (d: number) => {
      elapsed.current = 0;
      setMsg(null);
      setI((cur) => {
        const next = cur + d;
        if (next > last) return cur;
        return Math.max(0, next);
      });
    },
    [last],
  );

  // Barra de progresso e avanço automático (no JS: a animação CSS some com "menos movimento").
  useEffect(() => {
    if (paused || sharing) return;
    let raf = 0;
    let prev = performance.now();
    const tick = (now: number) => {
      elapsed.current += now - prev;
      prev = now;
      const p = Math.min(1, elapsed.current / DURATION);
      if (bar.current) bar.current.style.width = `${p * 100}%`;
      if (p >= 1) {
        if (i < last) go(1);
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [i, paused, sharing, last, go]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "ArrowRight" || e.key === " ") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if (e.key === "Escape") router.push(exitHref);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, router, exitHref]);

  const onDown = () => {
    held.current = false;
    holdTimer.current = setTimeout(() => {
      held.current = true;
      setPaused(true);
    }, 220);
  };
  const onUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (holdTimer.current) clearTimeout(holdTimer.current);
    if (held.current) {
      setPaused(false);
      return;
    }
    const r = e.currentTarget.getBoundingClientRect();
    go(e.clientX - r.left < r.width / 3 ? -1 : 1);
  };

  async function share() {
    setSharing(true);
    setMsg(null);
    try {
      const blob = await drawRetroSlide(slide, retro.year);
      if (!blob) throw new Error("canvas");
      const file = new File([blob], `retrospectiva-${retro.year}-${i + 1}.png`, { type: "image/png" });
      if (navigator.canShare?.({ files: [file] })) {
        await navigator.share({ files: [file], text: slide.share });
      } else {
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = file.name;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
        setMsg("Imagem baixada! É só postar nos stories. 📲");
      }
    } catch (e) {
      if ((e as Error).name !== "AbortError") setMsg("Não deu para gerar a imagem. Tente de novo.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black" role="dialog" aria-label={`Retrospectiva ${retro.year}`}>
      <div className="relative h-full w-full max-w-[460px] overflow-hidden sm:h-[min(92vh,820px)] sm:rounded-3xl sm:shadow-2xl">
        <div className="absolute inset-0 select-none" onPointerDown={onDown} onPointerUp={onUp} onPointerLeave={() => holdTimer.current && clearTimeout(holdTimer.current)}>
          {retro.slides.map((s, k) =>
            Math.abs(k - i) <= 1 ? (
              <div key={s.id} className="absolute inset-0 transition-opacity duration-300" style={{ opacity: k === i ? 1 : 0 }} aria-hidden={k !== i}>
                <Slide slide={s} active={k === i} />
              </div>
            ) : null,
          )}
        </div>

        {/* Barras de progresso e topo */}
        <div className="pointer-events-none absolute inset-x-0 top-0 bg-gradient-to-b from-black/35 to-transparent px-3 pb-6 pt-3">
          <div className="flex gap-1">
            {retro.slides.map((s, k) => (
              <div key={s.id} className="h-1 flex-1 overflow-hidden rounded-full bg-white/35">
                <div ref={k === i ? bar : undefined} className="h-full rounded-full bg-white" style={{ width: k < i ? "100%" : "0%" }} />
              </div>
            ))}
          </div>
          <div className="pointer-events-auto mt-3 flex items-center justify-between text-white">
            <p className="font-display text-sm font-extrabold drop-shadow">BoraTreinar · {retro.year}</p>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setPaused((p) => !p)}
                className="grid size-9 place-items-center rounded-full hover:bg-white/15"
                aria-label={paused ? "Continuar" : "Pausar"}
              >
                {paused ? <Play className="size-5" /> : <Pause className="size-5" />}
              </button>
              <button type="button" onClick={() => router.push(exitHref)} className="grid size-9 place-items-center rounded-full hover:bg-white/15" aria-label="Fechar">
                <X className="size-6" />
              </button>
            </div>
          </div>
        </div>

        {/* Compartilhar */}
        <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 bg-gradient-to-t from-black/40 to-transparent px-5 pb-6 pt-10">
          {msg && <p className="rounded-full bg-black/60 px-3 py-1 text-center text-xs font-semibold text-white">{msg}</p>}
          <div className="flex w-full gap-2">
            <button
              type="button"
              onClick={share}
              disabled={sharing}
              className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-white font-display text-base font-extrabold text-anil-900 shadow-lg active:scale-95 disabled:opacity-70"
            >
              {sharing ? <Loader2 className="size-5 animate-spin" /> : <Share2 className="size-5" />}
              Compartilhar
            </button>
            {i === last && (
              <button
                type="button"
                onClick={() => go(-last)}
                className="flex h-12 items-center justify-center gap-2 rounded-full bg-white/20 px-4 font-display text-sm font-extrabold text-white backdrop-blur active:scale-95"
              >
                Ver de novo
              </button>
            )}
          </div>
          <p className="flex items-center gap-1 text-[11px] font-medium text-white/80">
            <Download className="size-3" aria-hidden /> Cada story vira uma imagem pronta para Instagram e WhatsApp
          </p>
        </div>
      </div>
    </div>
  );
}
