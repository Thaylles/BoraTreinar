import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, View, type GestureResponderEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { Pause, Play, Share2, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Svg, { Defs, Path, RadialGradient, Stop } from "react-native-svg";
import { RETRO_THEMES, retroNumber, type Retro, type RetroSlide } from "@/lib/retro";
import { Text } from "~/ui";

const DURATION = 7500;
type Theme = (typeof RETRO_THEMES)[keyof typeof RETRO_THEMES];

function useCalm() {
  const [calm, setCalm] = useState(false);
  useEffect(() => {
    void AccessibilityInfo.isReduceMotionEnabled().then(setCalm);
    const sub = AccessibilityInfo.addEventListener("reduceMotionChanged", setCalm);
    return () => sub.remove();
  }, []);
  return calm;
}

/** Entrada animada (sobe e aparece, ou "pula" com escala). */
function Enter({ delay = 0, pop, still, children, style }: { delay?: number; pop?: boolean; still?: boolean; children: React.ReactNode; style?: object }) {
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return;
    const a = pop
      ? Animated.spring(v, { toValue: 1, delay, friction: 5, tension: 90, useNativeDriver: true })
      : Animated.timing(v, { toValue: 1, delay, duration: 550, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, delay, pop, still]);
  const transform = pop
    ? [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["-8deg", "0deg"] }) }]
    : [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [24, 0] }) }];
  return <Animated.View style={[{ opacity: v.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 1, 1] }), transform }, style]}>{children}</Animated.View>;
}

type LoopKind = "float" | "bounce" | "spin" | "wiggle" | "pulse" | "lift";
const LOOP_MS: Record<LoopKind, number> = { spin: 24000, float: 3500, bounce: 800, wiggle: 600, pulse: 500, lift: 550 };

/** Movimento contínuo (flutuar, quicar, girar, balançar, pulsar). */
function Loop({ kind, still, children, style, delay = 0, ms }: { kind: LoopKind; still?: boolean; children?: React.ReactNode; style?: object; delay?: number; ms?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const dur = ms ?? LOOP_MS[kind];
    const a =
      kind === "spin"
        ? Animated.loop(Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.linear, useNativeDriver: true }))
        : Animated.loop(
            Animated.sequence([
              Animated.delay(delay),
              Animated.timing(v, { toValue: 1, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
              Animated.timing(v, { toValue: 0, duration: dur, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
            ]),
          );
    a.start();
    return () => a.stop();
  }, [v, kind, still, delay, ms]);
  const r = (to: string) => v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", to] });
  const n = (to: number, from = 0) => v.interpolate({ inputRange: [0, 1], outputRange: [from, to] });
  const transform =
    kind === "spin"
      ? [{ rotate: r("360deg") }]
      : kind === "float"
        ? [{ translateX: n(16) }, { translateY: n(-24) }]
        : kind === "bounce"
          ? [{ translateY: n(-14) }, { rotate: r("-6deg") }]
          : kind === "wiggle"
            ? [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["-10deg", "10deg"] }) }]
            : kind === "pulse"
              ? [{ scale: n(1.25, 1) }]
              : [{ translateY: n(-16) }];
  return <Animated.View style={[style, { transform }]}>{children}</Animated.View>;
}

/** Raios girando atrás do emoji. */
function Rays({ color, size, still }: { color: string; size: number; still?: boolean }) {
  const r = size / 2;
  const wedges = Array.from({ length: 12 }, (_, k) => {
    const a0 = (k * Math.PI * 2) / 12;
    const a1 = a0 + Math.PI / 15;
    return `M${r},${r} L${r + r * Math.cos(a0)},${r + r * Math.sin(a0)} A${r},${r} 0 0 1 ${r + r * Math.cos(a1)},${r + r * Math.sin(a1)} Z`;
  });
  return (
    <View pointerEvents="none" style={{ position: "absolute", width: size, height: size, left: "50%", top: "50%", marginLeft: -r, marginTop: -r, opacity: 0.25 }}>
      <Loop kind="spin" still={still} style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Defs>
            <RadialGradient id="fade" cx="50%" cy="50%" r="50%">
              <Stop offset="0.2" stopColor={color} stopOpacity="1" />
              <Stop offset="1" stopColor={color} stopOpacity="0" />
            </RadialGradient>
          </Defs>
          {wedges.map((d, k) => (
            <Path key={k} d={d} fill="url(#fade)" />
          ))}
        </Svg>
      </Loop>
    </View>
  );
}

/** Faixa com texto correndo. */
function Ribbon({ text, t, still }: { text: string; t: Theme; still?: boolean }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const a = Animated.loop(Animated.timing(v, { toValue: 1, duration: 14000, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, [v, still]);
  return (
    <View pointerEvents="none" style={{ marginHorizontal: -40, marginTop: 30, marginBottom: 4, transform: [{ rotate: "-4deg" }], backgroundColor: t.accent, overflow: "hidden", paddingVertical: 5, zIndex: 2 }}>
      <Animated.View style={{ width: 4000, flexDirection: "row", transform: [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, -700] }) }] }}>
        <Text className="font-display text-xl font-extrabold" style={{ color: t.from, width: 4000 }}>
          {`${text} ★ `.repeat(8)}
        </Text>
      </Animated.View>
    </View>
  );
}

function CountUp({ value, still, style }: { value: number; still?: boolean; style: object }) {
  const [n, setN] = useState(still ? value : 0);
  useEffect(() => {
    if (still) return;
    let raf = 0;
    const t0 = Date.now();
    const tick = () => {
      const p = Math.min(1, (Date.now() - t0) / 1400);
      const eased = 1 - Math.pow(1 - p, 4);
      setN(p < 1 ? (Number.isInteger(value) ? Math.round(value * eased) : value * eased) : value);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [value, still]);
  return (
    <Text className="font-display font-extrabold" style={style} numberOfLines={1} adjustsFontSizeToFit>
      {retroNumber(n)}
    </Text>
  );
}

/** O número grande cabe na largura do celular sem depender de ajuste automático da fonte. */
const numberSize = (text: string) => {
  const fontSize = text.length <= 3 ? 150 : text.length <= 5 ? 112 : text.length <= 7 ? 86 : text.length <= 9 ? 70 : 58;
  return { fontSize, lineHeight: Math.round(fontSize * 1.08) };
};

const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
  left: (i * 37) % 100,
  delay: ((i * 230) % 3000) as number,
  dur: 3200 + ((i * 13) % 10) * 250,
  color: ["#ffc72c", "#009c3b", "#1a3f99", "#ffffff"][i % 4],
  size: 7 + (i % 3) * 4,
  round: i % 3 === 0,
}));

function ConfettiPiece({ c, height }: { c: (typeof CONFETTI)[number]; height: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.sequence([Animated.delay(c.delay), Animated.timing(v, { toValue: 1, duration: c.dur, easing: Easing.linear, useNativeDriver: true })]));
    a.start();
    return () => a.stop();
  }, [v, c]);
  return (
    <Animated.View
      style={{
        position: "absolute",
        top: -20,
        left: `${c.left}%`,
        width: c.size,
        height: c.round ? c.size : c.size * 1.8,
        borderRadius: c.round ? 99 : 2,
        backgroundColor: c.color,
        transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, height + 40] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "720deg"] }) }],
      }}
    />
  );
}

function Confetti({ height }: { height: number }) {
  return (
    <View pointerEvents="none" style={{ position: "absolute", inset: 0, overflow: "hidden" }}>
      {CONFETTI.map((c, i) => (
        <ConfettiPiece key={i} c={c} height={height} />
      ))}
    </View>
  );
}

function Bar({ pct, color, opacity, delay, still, radius = 6 }: { pct: number; color: string; opacity: number; delay: number; still?: boolean; radius?: number }) {
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return;
    const a = Animated.timing(v, { toValue: 1, delay, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [v, delay, still]);
  return (
    <Animated.View
      style={{
        width: "100%",
        borderRadius: radius,
        backgroundColor: color,
        opacity,
        height: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", `${pct}%`] }),
      }}
    />
  );
}

/** Muda a opacidade depois de um tempo: apaga (to < 1) ou acende (to = 1) o que está dentro. */
function Fade({ delay, to, still, children, style }: { delay: number; to: number; still?: boolean; children?: React.ReactNode; style?: object }) {
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return;
    const a = Animated.timing(v, { toValue: 1, delay, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: true });
    a.start();
    return () => a.stop();
  }, [v, delay, still]);
  const dim = to < 1;
  return (
    <Animated.View
      style={[
        style,
        {
          opacity: v.interpolate({ inputRange: [0, 1], outputRange: [dim ? 1 : 0, to] }),
          transform: [{ scale: v.interpolate({ inputRange: [0, 1], outputRange: [1, dim ? 0.94 : 1] }) }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

/** Barra horizontal que enche de 0 até `pct` %. */
function Fill({ pct, delay, duration, still, style, linear }: { pct: number; delay: number; duration: number; still?: boolean; style: object; linear?: boolean }) {
  const v = useRef(new Animated.Value(still ? 1 : 0)).current;
  useEffect(() => {
    if (still) return;
    const a = Animated.timing(v, { toValue: 1, delay, duration, easing: linear ? Easing.linear : Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [v, delay, duration, still, linear]);
  return <Animated.View style={[style, { width: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", `${pct}%`] }) }]} />;
}

type VisualOf<K> = Extract<NonNullable<RetroSlide["visual"]>, { kind: K }>;

/** "Você passou X% da galera": tartarugas ficam pra trás, o troféu corre na barra. */
function Meter({ v, t, still }: { v: VisualOf<"meter">; t: Theme; still?: boolean }) {
  const passed = Math.round(v.value / 10);
  const p = useRef(new Animated.Value(still ? 1 : 0)).current;
  const [w, setW] = useState(0);
  useEffect(() => {
    if (still || !w) return;
    const a = Animated.timing(p, { toValue: 1, delay: 600, duration: 2000, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [p, still, w]);
  return (
    <View style={{ flex: 1, minHeight: 170, justifyContent: "center", gap: 18 }}>
      <View style={{ flexDirection: "row", justifyContent: "space-between" }}>
        {Array.from({ length: 10 }, (_, k) => (
          <Enter key={k} pop delay={400 + k * 60} still={still}>
            {k < passed ? (
              <Fade delay={1000 + k * 160} to={0.4} still={still}>
                <Text style={{ fontSize: 27, lineHeight: 34 }}>🐢</Text>
              </Fade>
            ) : (
              <Text style={{ fontSize: 27, lineHeight: 34 }}>🏃</Text>
            )}
          </Enter>
        ))}
      </View>
      <View style={{ height: 70 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 8, height: 18, borderRadius: 9, backgroundColor: t.text, opacity: 0.25 }} />
        <Animated.View
          style={{ position: "absolute", left: 0, bottom: 8, height: 18, borderRadius: 9, backgroundColor: t.accent, width: p.interpolate({ inputRange: [0, 1], outputRange: [0, (w * v.value) / 100] }) }}
        />
        <Animated.View style={{ position: "absolute", bottom: 0, left: p.interpolate({ inputRange: [0, 1], outputRange: [-28, (w * v.value) / 100 - 28] }) }}>
          <Loop kind="bounce" still={still}>
            <Text style={{ fontSize: 50, lineHeight: 60 }}>🏆</Text>
          </Loop>
        </Animated.View>
      </View>
      <Enter pop delay={2400} still={still}>
        <Text className="font-display text-5xl font-extrabold" style={{ color: t.accent, lineHeight: 56 }}>
          {v.label}
        </Text>
      </Enter>
    </View>
  );
}

/** Quiz: o tempo corre na barrinha e, depois, o chute certo acende. */
function Quiz({ v, t, still }: { v: VisualOf<"quiz">; t: Theme; still?: boolean }) {
  const REVEAL = 3300;
  return (
    <View style={{ flex: 1, justifyContent: "center", gap: 12 }}>
      <View style={{ height: 10, borderRadius: 5, overflow: "hidden", backgroundColor: `${t.text}2e` }}>
        <Fill pct={100} delay={600} duration={2600} linear still={still} style={{ height: "100%", borderRadius: 5, backgroundColor: t.accent }} />
      </View>
      {v.options.map((o, k) => {
        const right = k === v.answer;
        const row = (mark: string, color: string) => (
          <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingHorizontal: 20, paddingVertical: 14 }}>
            <Text className="font-display text-4xl font-extrabold" style={{ color, lineHeight: 44 }}>
              {o}
            </Text>
            <Enter pop delay={REVEAL + 200} still={still}>
              <Text style={{ fontSize: 34, lineHeight: 42 }}>{mark}</Text>
            </Enter>
          </View>
        );
        const box = { borderRadius: 24, overflow: "hidden", backgroundColor: `${t.text}21` } as const;
        return (
          <Enter key={k} delay={400 + k * 180} still={still}>
            {right ? (
              <View style={box}>
                {row("", t.text)}
                <Fade delay={REVEAL} to={1} still={still} style={{ position: "absolute", inset: 0, backgroundColor: t.accent }}>
                  {row("✅", t.from)}
                </Fade>
              </View>
            ) : (
              <Fade delay={REVEAL} to={0.35} still={still} style={box}>
                {row("❌", t.text)}
              </Fade>
            )}
          </Enter>
        );
      })}
      <Enter pop delay={REVEAL + 400} still={still}>
        <Text className="text-center font-display text-2xl font-extrabold" style={{ color: t.text }}>
          Próximo story: a resposta! 👉
        </Text>
      </Enter>
    </View>
  );
}

function Visual({ slide, t, still }: { slide: RetroSlide; t: Theme; still?: boolean }) {
  const v = slide.visual;
  if (!v) return null;
  const center = { flex: 1, alignItems: "center", justifyContent: "center" } as const;
  if (v.kind === "emoji")
    return (
      <View style={center}>
        <Rays color={t.accent} size={460} still={still} />
        <Enter pop delay={500} still={still}>
          <Loop kind="bounce" still={still}>
            <Text style={{ fontSize: 150, lineHeight: 175 }}>{v.emoji}</Text>
          </Loop>
        </Enter>
      </View>
    );
  if (v.kind === "stack") return <Stack v={v} t={t} still={still} />;
  if (v.kind === "bars") {
    const hi = Math.max(1, ...v.values);
    return (
      <View style={{ flex: 1, minHeight: 170, flexDirection: "row", alignItems: "flex-end", gap: 5 }}>
        {v.values.map((val, i) => (
          <View key={i} style={{ flex: 1, height: "100%", alignItems: "center", justifyContent: "flex-end", gap: 4 }}>
            {i === v.highlight ? (
              <Enter pop delay={1200} still={still}>
                <Text className="font-display text-lg font-extrabold" style={{ color: t.accent }}>
                  {val}
                </Text>
              </Enter>
            ) : null}
            <View style={{ flex: i === v.highlight ? 0.92 : 1, width: "100%", justifyContent: "flex-end" }}>
              <Bar pct={Math.max(4, (val / hi) * 100)} color={i === v.highlight ? t.accent : t.text} opacity={i === v.highlight ? 1 : 0.25} delay={400 + i * 60} still={still} />
            </View>
            <Text className="text-xs font-bold" style={{ color: t.soft }}>
              {v.labels[i]}
            </Text>
          </View>
        ))}
      </View>
    );
  }
  if (v.kind === "equals") {
    const each = v.count === 1 ? 100 : v.count <= 4 ? 58 : 46;
    return (
      <View style={center}>
        <Rays color={t.accent} size={460} still={still} />
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10 }}>
          <Enter pop delay={500} still={still}>
            <Loop kind="lift" still={still}>
              <Text style={{ fontSize: 96, lineHeight: 112 }}>{v.left}</Text>
            </Loop>
          </Enter>
          <Enter pop delay={900} still={still}>
            <Loop kind="pulse" still={still}>
              <Text className="font-display font-extrabold" style={{ color: t.accent, fontSize: 64, lineHeight: 72 }}>
                =
              </Text>
            </Loop>
          </Enter>
          <View style={{ maxWidth: "45%", flexDirection: "row", flexWrap: "wrap", justifyContent: "center" }}>
            {Array.from({ length: v.count }, (_, i) => (
              <Enter key={i} pop delay={1200 + i * 150} still={still}>
                <Text style={{ fontSize: each, lineHeight: each * 1.15 }}>{v.right}</Text>
              </Enter>
            ))}
          </View>
        </View>
        <Enter delay={1600} still={still}>
          <Text className="mt-2 font-display text-3xl font-extrabold" style={{ color: t.text }}>
            = {v.caption}
          </Text>
        </Enter>
      </View>
    );
  }
  if (v.kind === "evolution") {
    const pct = Math.max(12, (v.from / v.to) * 100);
    const col = (label: string, kg: number, h: number, hi: boolean, delay: number) => (
      <View style={{ width: "34%", height: "100%", alignItems: "center", justifyContent: "flex-end", gap: 6 }}>
        <Enter pop delay={delay + 600} still={still}>
          <Text className="font-display text-3xl font-extrabold" style={{ color: hi ? t.accent : t.text }}>
            {retroNumber(kg)} kg
          </Text>
        </Enter>
        <View style={{ height: `${h * 0.68}%`, width: "100%", justifyContent: "flex-end" }}>
          <Bar pct={100} color={hi ? t.accent : t.text} opacity={hi ? 1 : 0.3} delay={delay} still={still} radius={18} />
        </View>
        <Text className="text-sm font-bold uppercase" style={{ color: t.soft }}>
          {label}
        </Text>
      </View>
    );
    return (
      <View style={{ flex: 1, minHeight: 200, flexDirection: "row", alignItems: "flex-end", justifyContent: "space-between" }}>
        {col(v.fromLabel, v.from, pct, false, 400)}
        <Enter pop delay={1300} still={still} style={{ marginBottom: 60 }}>
          <Loop kind="bounce" still={still}>
            <Text style={{ fontSize: 56, lineHeight: 66 }}>🚀</Text>
          </Loop>
        </Enter>
        {col(v.toLabel, v.to, 100, true, 900)}
      </View>
    );
  }
  if (v.kind === "track") return <Track v={v} t={t} still={still} />;
  if (v.kind === "meter") return <Meter v={v} t={t} still={still} />;
  if (v.kind === "quiz") return <Quiz v={v} t={t} still={still} />;
  if (v.kind === "badges") {
    const big = v.items.length <= 4;
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 }}>
          {v.items.map((b, i) => (
            <Enter key={i} pop delay={500 + i * 180} still={still} style={{ width: big ? "48.5%" : "31.8%" }}>
              <View style={{ alignItems: "center", gap: 4, borderRadius: 24, paddingVertical: 10, paddingHorizontal: 4, backgroundColor: `${t.text}1f` }}>
                <Loop kind="wiggle" delay={(i % 3) * 200} still={still}>
                  <Text style={{ fontSize: big ? 58 : 42, lineHeight: big ? 68 : 50 }}>{b.emoji}</Text>
                </Loop>
                <Text className="text-center text-xs font-bold" style={{ color: t.soft }} numberOfLines={2}>
                  {b.title}
                </Text>
              </View>
            </Enter>
          ))}
        </View>
      </View>
    );
  }
  if (v.kind === "versus") {
    const card = (c: typeof v.left, delay: number, hi: boolean) => (
      <Enter pop delay={delay} still={still} style={{ width: "43%" }}>
        <View style={{ alignItems: "center", gap: 2, borderRadius: 28, paddingVertical: 18, paddingHorizontal: 6, backgroundColor: hi ? t.accent : `${t.text}24` }}>
          <Loop kind="lift" still={still}>
            <Text style={{ fontSize: 72, lineHeight: 84 }}>{c.emoji}</Text>
          </Loop>
          <Text className="font-display font-extrabold" style={{ color: hi ? t.from : t.text, fontSize: 36, lineHeight: 42 }} numberOfLines={1} adjustsFontSizeToFit>
            {c.value}
          </Text>
          <Text className="text-sm font-bold uppercase" style={{ color: hi ? t.from : t.text, opacity: 0.8 }}>
            {c.label}
          </Text>
        </View>
      </Enter>
    );
    return (
      <View style={{ flex: 1, minHeight: 200, flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
        <Rays color={t.accent} size={460} still={still} />
        {card(v.left, 500, false)}
        <Enter pop delay={1000} still={still}>
          <Loop kind="pulse" still={still}>
            <Text className="font-display font-extrabold" style={{ color: t.accent, fontSize: 36, lineHeight: 44 }}>
              →
            </Text>
          </Loop>
        </Enter>
        {card(v.right, 1300, true)}
      </View>
    );
  }
  const summary = v.kind === "summary";
  const medals = ["🥇", "🥈", "🥉"];
  return (
    <View style={{ flex: 1, justifyContent: "flex-end" }}>
      <View style={summary ? { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 10 } : { gap: 10 }}>
        {v.items.map((it, i) => (
          <Enter key={it.label} pop={summary} delay={500 + i * 150} still={still} style={summary ? { width: "48.5%" } : undefined}>
            <View className={summary ? "rounded-3xl px-4 py-4" : "rounded-3xl px-4 py-3.5"} style={{ backgroundColor: `${t.text}24` }}>
              {summary ? (
                <>
                  <Text className="font-display text-4xl font-extrabold" style={{ color: t.accent, lineHeight: 44 }} numberOfLines={1} adjustsFontSizeToFit>
                    {it.value}
                  </Text>
                  <Text className="text-sm font-semibold" style={{ color: t.text }}>
                    {it.label}
                  </Text>
                </>
              ) : (
                <View className="flex-row items-center justify-between gap-3">
                  <Text className="flex-1 text-lg font-bold" style={{ color: t.text }} numberOfLines={1}>
                    {medals[i] ? `${medals[i]} ` : ""}
                    {it.label.replace(/^\d+\. /, "")}
                  </Text>
                  <Text className="font-display text-lg font-extrabold" style={{ color: t.accent }}>
                    {it.value}
                  </Text>
                </View>
              )}
            </View>
          </Enter>
        ))}
      </View>
    </View>
  );
}

/** Pilha de emojis: o tamanho de cada um sai do espaço que sobrou, para nunca subir na faixa. */
function Stack({ v, t, still }: { v: VisualOf<"stack">; t: Theme; still?: boolean }) {
  const [box, setBox] = useState<{ w: number; h: number } | null>(null);
  const shown = Math.min(v.count, 24);
  const extra = v.count > shown ? 62 : 0;
  let cell = 30;
  if (box) {
    for (const c of [72, 64, 56, 50, 44, 40, 36, 32, 28]) {
      const cols = Math.max(1, Math.floor(box.w / c));
      if (Math.ceil(shown / cols) * c + extra <= box.h) {
        cell = c;
        break;
      }
    }
  }
  return (
    <View style={{ flex: 1, justifyContent: "flex-end" }} onLayout={(e) => setBox({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {box ? (
        <>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {Array.from({ length: shown }, (_, i) => (
              <Enter key={i} pop delay={500 + i * 45} still={still} style={{ width: cell, height: cell, alignItems: "center", justifyContent: "center" }}>
                <Loop kind="wiggle" delay={(i % 5) * 150} still={still}>
                  <Text style={{ fontSize: Math.round(cell * 0.72), lineHeight: Math.round(cell * 0.9) }}>{v.emoji}</Text>
                </Loop>
              </Enter>
            ))}
          </View>
          {extra ? (
            <Enter pop delay={600 + shown * 45} still={still}>
              <Text className="mt-1 font-display text-5xl font-extrabold" style={{ color: t.accent, lineHeight: 56 }}>
                × {retroNumber(v.count)}
              </Text>
            </Enter>
          ) : null}
        </>
      ) : null}
    </View>
  );
}

/** Pista: o bonequinho corre até a bandeirada. */
function Track({ v, t, still }: { v: VisualOf<"track">; t: Theme; still?: boolean }) {
  const p = useRef(new Animated.Value(still ? 1 : 0)).current;
  const [w, setW] = useState(0);
  useEffect(() => {
    if (still || !w) return;
    const a = Animated.timing(p, { toValue: 1, delay: 500, duration: 2200, easing: Easing.out(Easing.cubic), useNativeDriver: false });
    a.start();
    return () => a.stop();
  }, [p, still, w]);
  const runW = 76;
  return (
    <View style={{ flex: 1, justifyContent: "center", gap: 16 }}>
      <View style={{ height: 96 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        <View style={{ position: "absolute", left: 0, right: 0, bottom: 12, height: 12, borderRadius: 6, backgroundColor: t.text, opacity: 0.3 }} />
        <Animated.View
          style={{ position: "absolute", left: 0, bottom: 12, height: 12, borderRadius: 6, backgroundColor: t.accent, width: p.interpolate({ inputRange: [0, 1], outputRange: [0, Math.max(0, w - 56)] }) }}
        />
        <Text style={{ position: "absolute", right: 0, bottom: 16, fontSize: 46, lineHeight: 54 }}>🏁</Text>
        <Animated.View style={{ position: "absolute", bottom: 16, left: p.interpolate({ inputRange: [0, 1], outputRange: [0, Math.max(0, w - runW - 60)] }) }}>
          <Loop kind="bounce" ms={220} still={still}>
            <Text style={{ fontSize: 64, lineHeight: 74, transform: [{ scaleX: -1 }] }}>{v.emoji}</Text>
          </Loop>
        </Animated.View>
      </View>
      <Enter delay={1800} still={still}>
        <Text className="font-display text-3xl font-extrabold" style={{ color: t.accent, lineHeight: 36 }}>
          {v.label}
        </Text>
      </Enter>
    </View>
  );
}

/** Um story. `still`: versão parada (para virar imagem), `share`: com marca e hashtag no rodapé. */
/** Altura em que um story cabe inteiro na tela; a imagem de compartilhar tem ainda o topo e o rodapé da marca. */
const CONTENT_H = 660;
const SHARE_H = 800;

function Slide({ slide, still, share, height, year, topPad = 84, bottomPad = 120 }: { slide: RetroSlide; still?: boolean; share?: boolean; height: number; year: number; topPad?: number; bottomPad?: number }) {
  const t = RETRO_THEMES[slide.theme];
  const len = slide.title?.length ?? 0;
  const titleSize = len <= 5 ? 128 : len <= 10 ? 76 : 54;
  const mark = slide.value != null ? retroNumber(slide.value) : String(year);
  // Em tela baixa o story encolhe por igual, sem cobrir texto nem botão (igual ao site).
  const room = height - topPad - bottomPad;
  const fit = room > 0 ? Math.min(1, Math.max(0.5, room / (share ? SHARE_H : CONTENT_H))) : 1;
  return (
    <View style={{ flex: 1, overflow: "hidden" }}>
      <LinearGradient colors={[t.from, t.to]} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={{ position: "absolute", inset: 0 }} />
      {/* Número gigante no fundo */}
      <Loop kind="float" ms={4500} still={still} style={{ position: "absolute", left: -24, bottom: "16%" }}>
        <Text
          numberOfLines={1}
          className="font-display font-extrabold"
          style={{ fontSize: 250, lineHeight: 270, color: t.text, opacity: 0.08, width: 1400, transform: [{ rotate: "-10deg" }] }}
        >
          {mark}
        </Text>
      </Loop>
      <Loop kind="float" still={still} style={{ position: "absolute", right: -64, top: 64, width: 250, height: 250, borderRadius: 125, backgroundColor: t.blob, opacity: 0.25 }} />
      <Loop kind="float" delay={1500} still={still} style={{ position: "absolute", left: -64, bottom: -40, width: 200, height: 200, borderRadius: 100, backgroundColor: t.blob, opacity: 0.2 }} />
      {slide.theme === "festa" && !still ? <Confetti height={height} /> : null}
      {share ? (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
          <View style={{ height: 5, backgroundColor: "#009c3b" }} />
          <View style={{ height: 3, backgroundColor: "#ffc72c" }} />
          <View style={{ height: 3, backgroundColor: "#1a3f99" }} />
        </View>
      ) : null}

      <View style={{ flex: 1, paddingHorizontal: 24, paddingTop: topPad, paddingBottom: bottomPad }}>
        <View style={fit < 1 ? { width: `${100 / fit}%`, height: room / fit, transform: [{ scale: fit }], transformOrigin: "top left" } : { flex: 1 }}>
          {share ? (
            <View style={{ marginBottom: 18 }}>
              <Text className="font-display text-lg font-extrabold" style={{ color: t.text }}>
                BoraTreinar
              </Text>
              <Text className="text-xs font-semibold" style={{ color: t.soft }}>
                Retrospectiva {year}
              </Text>
            </View>
          ) : null}
          <Enter still={still}>
            <Text className="text-2xl font-bold" style={{ color: t.soft, lineHeight: 28 }}>
              {slide.lead}
            </Text>
          </Enter>
          {slide.value != null ? (
            <Enter pop delay={150} still={still}>
              <CountUp value={slide.value} still={still} style={{ color: t.accent, ...numberSize(retroNumber(slide.value)) }} />
              {slide.unit ? (
                <Text className="font-display font-extrabold" style={{ color: t.text, fontSize: 38, lineHeight: 42 }}>
                  {slide.unit}
                </Text>
              ) : null}
            </Enter>
          ) : slide.title ? (
            <Enter pop delay={150} still={still} style={{ marginTop: 4 }}>
              <Text
                className="font-display font-extrabold"
                style={{ color: t.accent, fontSize: titleSize, lineHeight: Math.round(titleSize * 1.04) }}
                adjustsFontSizeToFit
                numberOfLines={len <= 5 ? 1 : 3}
              >
                {slide.title}
              </Text>
            </Enter>
          ) : null}
          <Enter delay={900} still={still} style={{ marginTop: 14 }}>
            <Text className="text-xl font-semibold" style={{ color: t.text, lineHeight: 27 }}>
              {slide.quip}
            </Text>
          </Enter>
          <Enter delay={600} still={still}>
            <Ribbon text={slide.ribbon ?? `BORA TREINAR ${year}`} t={t} still={still} />
          </Enter>
          <View style={{ flex: 1, marginTop: 16 }}>
            <Visual slide={slide} t={t} still={still} />
          </View>
          {share ? (
            <View style={{ marginTop: 16 }}>
              <Text className="font-display text-base font-extrabold" style={{ color: t.text }}>
                #RetrospectivaBoraTreinar
              </Text>
              <Text className="text-xs font-semibold" style={{ color: t.soft }}>
                Treine com o BoraTreinar 🇧🇷
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

export function RetroStories({ retro, onClose }: { retro: Retro; onClose: () => void }) {
  const insets = useSafeAreaInsets();
  const calm = useCalm();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [size, setSize] = useState({ w: 0, h: 0 });
  const progress = useRef(new Animated.Value(0)).current;
  const shot = useRef<React.ComponentRef<typeof View>>(null);
  const last = retro.slides.length - 1;
  const slide = retro.slides[i];

  const go = useCallback(
    (d: number) => {
      setMsg(null);
      progress.setValue(0);
      setI((cur) => Math.min(last, Math.max(0, cur + d)));
    },
    [last, progress],
  );

  // Barra do story atual: anda sozinha e passa para o próximo no fim (pausa ao segurar ou compartilhar).
  useEffect(() => {
    if (paused || busy) return;
    let done = false;
    progress.stopAnimation((cur) => {
      const a = Animated.timing(progress, { toValue: 1, duration: DURATION * (1 - cur), easing: Easing.linear, useNativeDriver: false });
      a.start(({ finished }) => {
        if (finished && !done && i < last) go(1);
      });
    });
    return () => {
      done = true;
      progress.stopAnimation();
    };
  }, [i, paused, busy, last, go, progress]);

  const onPress = (e: GestureResponderEvent) => {
    if (!size.w) return;
    go(e.nativeEvent.locationX < size.w / 3 ? -1 : 1);
  };

  async function share() {
    setBusy(true);
    setMsg(null);
    try {
      const uri = await captureRef(shot, { format: "png", quality: 1, width: 1080, height: 1920, fileName: `retrospectiva-${retro.year}-${i + 1}` });
      if (Platform.OS !== "web" && (await Sharing.isAvailableAsync())) await Sharing.shareAsync(uri, { mimeType: "image/png", dialogTitle: "Compartilhar retrospectiva" });
      else setMsg("Compartilhamento indisponível neste aparelho.");
    } catch {
      setMsg("Não deu para gerar a imagem. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#000" }} onLayout={(e) => setSize({ w: e.nativeEvent.layout.width, h: e.nativeEvent.layout.height })}>
      {/* Fora da tela: o story atual parado, em 9:16, para virar imagem. */}
      <View style={{ position: "absolute", left: -10000, top: 0 }} pointerEvents="none">
        <View ref={shot} collapsable={false} style={{ width: 360, height: 640 }}>
          <Slide key={slide.id} slide={slide} still share height={640} year={retro.year} topPad={34} bottomPad={26} />
        </View>
      </View>

      <Pressable style={{ flex: 1 }} onPress={onPress} onLongPress={() => setPaused(true)} onPressOut={() => paused && setPaused(false)} delayLongPress={220}>
        <Slide key={slide.id} slide={slide} still={calm} height={size.h} year={retro.year} topPad={insets.top + 76} bottomPad={insets.bottom + 120} />
      </Pressable>

      {/* Sombra atrás do topo e dos botões (legível também nos stories claros) */}
      <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,.38)", "rgba(0,0,0,0)"]} style={{ position: "absolute", left: 0, right: 0, top: 0, height: insets.top + 90 }} />
      <LinearGradient pointerEvents="none" colors={["rgba(0,0,0,0)", "rgba(0,0,0,.4)"]} style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: insets.bottom + 130 }} />

      {/* Barras e topo */}
      <View style={{ position: "absolute", left: 0, right: 0, top: insets.top + 8, paddingHorizontal: 12 }} pointerEvents="box-none">
        <View style={{ flexDirection: "row", gap: 4 }} pointerEvents="none">
          {retro.slides.map((s, k) => (
            <View key={s.id} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: "rgba(255,255,255,.35)", overflow: "hidden" }}>
              <Animated.View
                style={{
                  height: "100%",
                  backgroundColor: "#fff",
                  width: k < i ? "100%" : k > i ? "0%" : progress.interpolate({ inputRange: [0, 1], outputRange: ["0%", "100%"] }),
                }}
              />
            </View>
          ))}
        </View>
        <View className="mt-2 flex-row items-center justify-between">
          <Text className="font-display text-sm font-extrabold text-white" style={{ textShadowColor: "rgba(0,0,0,.4)", textShadowRadius: 4 }}>
            BoraTreinar · {retro.year}
          </Text>
          <View className="flex-row items-center gap-1">
            <Pressable onPress={() => setPaused((p) => !p)} hitSlop={8} className="size-10 items-center justify-center rounded-full" accessibilityLabel={paused ? "Continuar" : "Pausar"}>
              {paused ? <Play size={20} color="#fff" /> : <Pause size={20} color="#fff" />}
            </Pressable>
            <Pressable onPress={onClose} hitSlop={8} className="size-10 items-center justify-center rounded-full" accessibilityLabel="Fechar">
              <X size={24} color="#fff" />
            </Pressable>
          </View>
        </View>
      </View>

      {/* Compartilhar */}
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, paddingHorizontal: 20, paddingBottom: insets.bottom + 18, gap: 8, alignItems: "center" }}>
        {msg ? (
          <Text className="rounded-full bg-black/60 px-3 py-1 text-center text-xs font-semibold text-white">{msg}</Text>
        ) : null}
        <View style={{ flexDirection: "row", gap: 8, width: "100%" }}>
          <Pressable
            onPress={share}
            disabled={busy}
            className="h-12 flex-1 flex-row items-center justify-center gap-2 rounded-full bg-white active:scale-95"
            style={{ opacity: busy ? 0.7 : 1 }}
          >
            <Share2 size={20} color="#001647" />
            <Text className="font-display text-base font-extrabold text-anil-900">{busy ? "Gerando imagem…" : "Compartilhar"}</Text>
          </Pressable>
          {i === last ? (
            <Pressable onPress={() => go(-last)} className="h-12 items-center justify-center rounded-full bg-white/20 px-4 active:scale-95">
              <Text className="font-display text-sm font-extrabold text-white">Ver de novo</Text>
            </Pressable>
          ) : null}
        </View>
        <Text className="text-[11px] font-medium text-white/80">Cada story vira uma imagem para Instagram e WhatsApp</Text>
      </View>
    </View>
  );
}
