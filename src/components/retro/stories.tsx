"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, Loader2, Pause, Play, Share2, X } from "lucide-react";
import { RETRO_THEMES, retroNumber, type Retro, type RetroSlide } from "@/lib/retro";
import { drawRetroSlide } from "./draw";

const DURATION = 7500;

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

type Theme = (typeof RETRO_THEMES)[keyof typeof RETRO_THEMES];

/** Raios girando atrás do emoji (enche o espaço e dá clima de festa). */
function Rays({ color }: { color: string }) {
  return (
    <div
      aria-hidden
      className="retro-spin absolute left-1/2 top-1/2 size-[min(120vw,560px)] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-25"
      style={{
        background: `repeating-conic-gradient(${color} 0deg 12deg, transparent 12deg 30deg)`,
        maskImage: "radial-gradient(circle, #000 25%, transparent 70%)",
        WebkitMaskImage: "radial-gradient(circle, #000 25%, transparent 70%)",
      }}
    />
  );
}

function Visual({ slide, t }: { slide: RetroSlide; t: Theme }) {
  const v = slide.visual;
  if (!v) return null;
  if (v.kind === "emoji")
    return (
      <div className="relative flex h-full min-h-40 items-center justify-center">
        <Rays color={t.accent} />
        <div className="retro-pop relative" style={{ animationDelay: "0.5s" }}>
          <span className="retro-bounce inline-block text-[clamp(120px,42vw,190px)] leading-none drop-shadow-xl" aria-hidden>
            {v.emoji}
          </span>
        </div>
      </div>
    );
  if (v.kind === "stack") {
    const shown = Math.min(v.count, 24);
    const size = shown <= 8 ? 62 : shown <= 16 ? 50 : 42;
    return (
      <div aria-hidden className="flex h-full flex-col justify-end">
        <div className="flex flex-wrap gap-1">
          {Array.from({ length: shown }, (_, i) => (
            <span key={i} className="retro-pop leading-none" style={{ fontSize: size, animationDelay: `${0.5 + i * 0.045}s` }}>
              <span className="retro-wiggle inline-block" style={{ animationDelay: `${(i % 5) * 0.2}s` }}>
                {v.emoji}
              </span>
            </span>
          ))}
        </div>
        {v.count > shown && (
          <p className="retro-pop mt-2 font-display text-5xl font-extrabold" style={{ color: t.accent, animationDelay: `${0.6 + shown * 0.045}s` }}>
            × {retroNumber(v.count)}
          </p>
        )}
      </div>
    );
  }
  if (v.kind === "bars") {
    const hi = Math.max(1, ...v.values);
    return (
      <div aria-hidden className="flex h-full min-h-44 items-end gap-1.5">
        {v.values.map((val, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
            {i === v.highlight && (
              <span className="retro-pop font-display text-lg font-extrabold" style={{ color: t.accent, animationDelay: "1.2s" }}>
                {val}
              </span>
            )}
            <div
              className={`retro-grow w-full rounded-lg ${i === v.highlight ? "retro-glow" : ""}`}
              style={{
                height: `${Math.max(4, (val / hi) * 88)}%`,
                background: i === v.highlight ? t.accent : t.text,
                opacity: i === v.highlight ? 1 : 0.25,
                animationDelay: `${0.4 + i * 0.06}s`,
              }}
            />
            <span className="text-xs font-bold" style={{ color: t.soft }}>
              {v.labels[i]}
            </span>
          </div>
        ))}
      </div>
    );
  }
  if (v.kind === "equals")
    return (
      <div aria-hidden className="relative flex h-full min-h-48 flex-col items-center justify-center gap-2">
        <Rays color={t.accent} />
        <div className="relative flex w-full items-center justify-center gap-3">
          <span className="retro-pop text-[clamp(80px,26vw,120px)] leading-none" style={{ animationDelay: "0.5s" }}>
            <span className="retro-lift inline-block">{v.left}</span>
          </span>
          <span className="retro-pop font-display text-7xl font-extrabold" style={{ color: t.accent, animationDelay: "0.9s" }}>
            <span className="retro-pulse inline-block">=</span>
          </span>
          <span className="flex max-w-[45%] flex-wrap justify-center">
            {Array.from({ length: v.count }, (_, i) => (
              <span key={i} className="retro-pop leading-none" style={{ fontSize: v.count === 1 ? 110 : v.count <= 4 ? 64 : 50, animationDelay: `${1.2 + i * 0.15}s` }}>
                {v.right}
              </span>
            ))}
          </span>
        </div>
        <p className="retro-up relative font-display text-3xl font-extrabold" style={{ animationDelay: "1.6s" }}>
          = {v.caption}
        </p>
      </div>
    );
  if (v.kind === "evolution") {
    const pct = Math.max(12, (v.from / v.to) * 100);
    const col = (label: string, kg: number, h: number, hi: boolean, delay: number) => (
      <div className="flex h-full w-[34%] flex-col items-center justify-end gap-2">
        <span className="retro-pop font-display text-3xl font-extrabold" style={{ color: hi ? t.accent : t.text, animationDelay: `${delay + 0.6}s` }}>
          {retroNumber(kg)} kg
        </span>
        <div
          className={`retro-grow w-full rounded-2xl ${hi ? "retro-glow" : ""}`}
          style={{ height: `${h * 0.68}%`, background: hi ? t.accent : t.text, opacity: hi ? 1 : 0.3, animationDelay: `${delay}s` }}
        />
        <span className="text-sm font-bold uppercase" style={{ color: t.soft }}>
          {label}
        </span>
      </div>
    );
    return (
      <div aria-hidden className="flex h-full min-h-52 items-end justify-between">
        {col(v.fromLabel, v.from, pct, false, 0.4)}
        <span className="retro-pop mb-16 text-6xl" style={{ animationDelay: "1.3s" }}>
          <span className="retro-bounce inline-block">🚀</span>
        </span>
        {col(v.toLabel, v.to, 100, true, 0.9)}
      </div>
    );
  }
  if (v.kind === "track")
    return (
      <div aria-hidden className="flex h-full min-h-40 flex-col justify-center gap-4">
        <div className="relative h-24">
          <div className="absolute inset-x-0 bottom-3 h-3 rounded-full opacity-30" style={{ background: t.text }} />
          <div className="retro-track absolute bottom-3 left-0 h-3 rounded-full" style={{ background: t.accent }} />
          <span className="absolute bottom-4 right-0 text-5xl leading-none">🏁</span>
          <span className="retro-run absolute bottom-4 left-0 text-7xl leading-none">
            <span className="retro-bounce inline-block" style={{ animationDuration: "0.45s" }}>
              <span className="inline-block -scale-x-100">{v.emoji}</span>
            </span>
          </span>
        </div>
        <p className="retro-up font-display text-3xl font-extrabold leading-tight" style={{ color: t.accent, animationDelay: "1.8s" }}>
          {v.label}
        </p>
      </div>
    );
  if (v.kind === "badges") {
    const big = v.items.length <= 4;
    return (
      <div aria-hidden className={`grid h-full content-center gap-2.5 ${big ? "grid-cols-2" : "grid-cols-3"}`}>
        {v.items.map((b, i) => (
          <div
            key={i}
            className="retro-pop flex flex-col items-center justify-center gap-1 rounded-3xl px-1 py-2.5 text-center"
            style={{ background: `color-mix(in srgb, ${t.text} 12%, transparent)`, animationDelay: `${0.5 + i * 0.18}s` }}
          >
            <span className="retro-wiggle inline-block leading-none" style={{ fontSize: big ? 64 : 46, animationDelay: `${(i % 3) * 0.3}s` }}>
              {b.emoji}
            </span>
            <span className="line-clamp-2 text-xs font-bold leading-tight" style={{ color: t.soft }}>
              {b.title}
            </span>
          </div>
        ))}
      </div>
    );
  }
  if (v.kind === "meter") {
    const crowd = 10;
    const passed = Math.round(v.value / 10);
    return (
      <div aria-hidden className="flex h-full min-h-44 flex-col justify-center gap-5">
        <div className="flex justify-between">
          {Array.from({ length: crowd }, (_, k) => (
            <span
              key={k}
              className="retro-pop text-[clamp(22px,7vw,32px)] leading-none"
              style={
                k < passed
                  ? { animation: `retro-pop 0.7s cubic-bezier(0.2, 0.8, 0.2, 1) ${0.4 + k * 0.06}s both, retro-dim 0.4s ease-out ${1 + k * 0.16}s both` }
                  : { animationDelay: `${0.4 + k * 0.06}s` }
              }
            >
              {k < passed ? "🐢" : "🏃"}
            </span>
          ))}
        </div>
        <div className="relative h-16">
          <div className="absolute inset-x-0 bottom-2 h-5 rounded-full opacity-25" style={{ background: t.text }} />
          <div className="retro-fill absolute bottom-2 left-0 h-5 rounded-full" style={{ width: `${v.value}%`, background: t.accent }} />
          <span className="retro-ride absolute bottom-0 -translate-x-1/2 text-6xl leading-none" style={{ left: `${v.value}%` }}>
            <span className="retro-bounce inline-block">🏆</span>
          </span>
        </div>
        <p className="retro-pop font-display text-5xl font-extrabold" style={{ color: t.accent, animationDelay: "2.4s" }}>
          {v.label}
        </p>
      </div>
    );
  }
  if (v.kind === "versus") {
    const card = (c: typeof v.left, delay: number, hi: boolean) => (
      <div
        className="retro-pop flex w-[44%] flex-col items-center gap-1 rounded-[28px] px-2 py-5 text-center"
        style={{ background: hi ? t.accent : `color-mix(in srgb, ${t.text} 14%, transparent)`, color: hi ? t.from : t.text, animationDelay: `${delay}s` }}
      >
        <span className="retro-lift inline-block text-[clamp(64px,20vw,92px)] leading-none" style={{ animationDelay: `${delay}s` }}>
          {c.emoji}
        </span>
        <span className="mt-1 font-display text-[clamp(30px,10vw,44px)] font-extrabold leading-none tabular-nums">{c.value}</span>
        <span className="text-sm font-bold uppercase tracking-wide opacity-80">{c.label}</span>
      </div>
    );
    return (
      <div aria-hidden className="relative flex h-full min-h-52 items-center justify-between">
        <Rays color={t.accent} />
        {card(v.left, 0.5, false)}
        <span className="retro-pop relative font-display text-4xl font-extrabold" style={{ color: t.accent, animationDelay: "1s" }}>
          <span className="retro-pulse inline-block">→</span>
        </span>
        {card(v.right, 1.3, true)}
      </div>
    );
  }
  if (v.kind === "quiz")
    return (
      <div aria-hidden className="flex h-full flex-col justify-center gap-3">
        <div className="h-2.5 overflow-hidden rounded-full" style={{ background: `color-mix(in srgb, ${t.text} 18%, transparent)` }}>
          <div className="retro-timer h-full w-full rounded-full" style={{ background: t.accent }} />
        </div>
        {v.options.map((o, k) => {
          const right = k === v.answer;
          const row = (mark: string, color?: string) => (
            <div className="flex items-center justify-between px-5 py-4" style={{ color }}>
              <span className="font-display text-4xl font-extrabold tabular-nums">{o}</span>
              <span className="retro-pop inline-block text-4xl leading-none" style={{ animationDelay: "3.5s" }}>
                {mark}
              </span>
            </div>
          );
          return (
            <div key={k} className="retro-slide" style={{ animationDelay: `${0.4 + k * 0.18}s` }}>
              <div className={`relative overflow-hidden rounded-3xl ${right ? "" : "retro-dim"}`} style={{ background: `color-mix(in srgb, ${t.text} 13%, transparent)` }}>
                {row(right ? "" : "❌")}
                {right && <div className="retro-reveal absolute inset-0" style={{ background: t.accent }}>{row("✅", t.from)}</div>}
              </div>
            </div>
          );
        })}
        <p className="retro-pop text-center font-display text-2xl font-extrabold" style={{ animationDelay: "3.7s" }}>
          Próximo story: a resposta! 👉
        </p>
      </div>
    );
  const summary = v.kind === "summary";
  const medals = ["🥇", "🥈", "🥉"];
  return (
    <div className="flex h-full flex-col justify-end">
      <ul className={summary ? "grid grid-cols-2 gap-2.5" : "space-y-2.5"}>
        {v.items.map((it, i) => (
          <li
            key={it.label}
            className={`${summary ? "retro-pop" : "retro-slide"} rounded-3xl px-4 ${summary ? "py-4" : "py-3.5"}`}
            style={{ background: `color-mix(in srgb, ${t.text} 14%, transparent)`, animationDelay: `${0.5 + i * 0.15}s` }}
          >
            {summary ? (
              <>
                <p className="font-display text-4xl font-extrabold leading-tight" style={{ color: t.accent }}>
                  {it.value}
                </p>
                <p className="text-sm font-semibold">{it.label}</p>
              </>
            ) : (
              <p className="flex items-center justify-between gap-3 text-lg font-bold">
                <span className="truncate">
                  {medals[i] ? `${medals[i]} ` : ""}
                  {it.label.replace(/^\d+\. /, "")}
                </span>
                <span className="shrink-0 font-display" style={{ color: t.accent }}>
                  {it.value}
                </span>
              </p>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Tamanho do número grande pelo comprimento (sempre cabe, sempre gigante). */
const bigSize = (text: string) => {
  const vw = text.length <= 3 ? 40 : text.length <= 5 ? 30 : text.length <= 7 ? 23 : 18;
  return `min(${vw}vw, ${Math.round(vw * 4.6)}px)`;
};

/** Espaço do topo (barras e botões) e do rodapé (Compartilhar), e a altura em que um story cabe inteiro. */
const TOP = 80;
const BOTTOM = 120;
const CONTENT_H = 630;

/** Em tela baixa (celular pequeno, barras do navegador) o story encolhe por igual, sem cobrir texto nem botão. */
function useFitScale(box: React.RefObject<HTMLElement | null>) {
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, Math.max(0.5, (el.clientHeight - TOP - BOTTOM) / CONTENT_H))));
    ro.observe(el);
    return () => ro.disconnect();
  }, [box]);
  return scale;
}

function Slide({ slide, active, year, scale }: { slide: RetroSlide; active: boolean; year: number; scale: number }) {
  const t = RETRO_THEMES[slide.theme];
  const n = useCountUp(slide.value, active);
  const ribbon = `${slide.ribbon ?? `BORA TREINAR ${year}`} ★ `.repeat(8);
  const mark = slide.value != null ? retroNumber(slide.value) : String(year);
  const titleSize = !slide.title ? "" : slide.title.length <= 5 ? "min(34vw,150px)" : slide.title.length <= 10 ? "min(19vw,92px)" : "min(13vw,64px)";
  return (
    <div className="absolute inset-0 overflow-hidden" style={{ background: `linear-gradient(160deg, ${t.from}, ${t.to})`, color: t.text }}>
      {/* Número gigante vazado no fundo */}
      <p
        aria-hidden
        className="retro-drift pointer-events-none absolute -left-6 bottom-[18%] whitespace-nowrap font-display font-extrabold leading-none opacity-[0.13]"
        style={{ fontSize: "min(62vw, 300px)", color: "transparent", WebkitTextStroke: `3px ${t.text}` }}
      >
        {mark}
      </p>
      <div aria-hidden className="retro-float absolute -right-16 top-16 size-64 rounded-full opacity-25" style={{ background: t.blob }} />
      <div aria-hidden className="retro-float absolute -bottom-10 -left-16 size-52 rounded-full opacity-20" style={{ background: t.blob, animationDelay: "-3s" }} />
      {slide.theme === "festa" && <Confetti />}

      <div className="relative h-full px-6" style={{ paddingTop: TOP, paddingBottom: BOTTOM }}>
        <div
          key={active ? "on" : "off"}
          className="flex origin-top-left flex-col"
          style={{ width: `${100 / scale}%`, height: `${100 / scale}%`, transform: scale < 1 ? `scale(${scale})` : undefined }}
        >
          <p className="retro-up text-2xl font-bold leading-tight" style={{ color: t.soft }}>
            {slide.lead}
          </p>
          {slide.value != null ? (
            <div className="retro-pop mt-1" style={{ animationDelay: "0.15s" }}>
              <p className="retro-punch font-display font-extrabold leading-[0.95] tabular-nums" style={{ color: t.accent, fontSize: bigSize(retroNumber(slide.value)) }}>
                {retroNumber(n)}
              </p>
              {slide.unit && <p className="font-display text-[clamp(30px,10vw,44px)] font-extrabold leading-[1.05]">{slide.unit}</p>}
            </div>
          ) : (
            slide.title && (
              <p className="retro-pop mt-1 font-display font-extrabold leading-[1]" style={{ color: t.accent, fontSize: titleSize, animationDelay: "0.15s" }}>
                {slide.title}
              </p>
            )
          )}
          <p className="retro-up mt-4 text-[22px] font-semibold leading-snug" style={{ animationDelay: "0.9s" }}>
            {slide.quip}
          </p>
          {/* Faixa correndo, entre o texto e a ilustração */}
          <div aria-hidden className="retro-up pointer-events-none relative z-10 -mx-10 mt-5 -rotate-[5deg] overflow-hidden py-1.5 shadow-lg" style={{ background: t.accent, animationDelay: "0.6s" }}>
            <p className="retro-marquee whitespace-nowrap font-display text-xl font-extrabold tracking-wide" style={{ color: t.from }}>
              {ribbon}
              {ribbon}
            </p>
          </div>
          <div className="relative mt-4 min-h-0 flex-1">{active && <Visual slide={slide} t={t} />}</div>
        </div>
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
  const stage = useRef<HTMLDivElement>(null);
  const scale = useFitScale(stage);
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
        <div ref={stage} className="absolute inset-0 select-none" onPointerDown={onDown} onPointerUp={onUp} onPointerLeave={() => holdTimer.current && clearTimeout(holdTimer.current)}>
          {retro.slides.map((s, k) =>
            Math.abs(k - i) <= 1 ? (
              <div key={s.id} className="absolute inset-0 transition-opacity duration-300" style={{ opacity: k === i ? 1 : 0 }} aria-hidden={k !== i}>
                <Slide slide={s} active={k === i} year={retro.year} scale={scale} />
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
