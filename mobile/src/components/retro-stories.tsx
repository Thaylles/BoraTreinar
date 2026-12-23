import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { AccessibilityInfo, Animated, Easing, Platform, Pressable, View, type GestureResponderEvent } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { captureRef } from "react-native-view-shot";
import * as Sharing from "expo-sharing";
import { Pause, Play, Share2, X } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { RETRO_THEMES, retroNumber, type Retro, type RetroSlide } from "@/lib/retro";
import { Text } from "~/ui";

const DURATION = 7000;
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

/** Movimento contínuo (flutuar, quicar, girar). */
function Loop({ kind, still, children, style, delay = 0 }: { kind: "float" | "bounce" | "spin"; still?: boolean; children?: React.ReactNode; style?: object; delay?: number }) {
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (still) return;
    const dur = kind === "spin" ? 24000 : kind === "float" ? 3500 : 800;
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
  }, [v, kind, still, delay]);
  const transform =
    kind === "spin"
      ? [{ rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "360deg"] }) }]
      : kind === "float"
        ? [{ translateX: v.interpolate({ inputRange: [0, 1], outputRange: [0, 16] }) }, { translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -24] }) }]
        : [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -14] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-6deg"] }) }];
  return <Animated.View style={[style, { transform }]}>{children}</Animated.View>;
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
  const fontSize = text.length <= 5 ? 92 : text.length <= 7 ? 76 : text.length <= 9 ? 62 : 52;
  return { fontSize, lineHeight: Math.round(fontSize * 1.13) };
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

function Bar({ pct, color, opacity, delay, still }: { pct: number; color: string; opacity: number; delay: number; still?: boolean }) {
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
        borderRadius: 6,
        backgroundColor: color,
        opacity,
        height: v.interpolate({ inputRange: [0, 1], outputRange: ["0%", `${pct}%`] }),
      }}
    />
  );
}

function Visual({ slide, t, still }: { slide: RetroSlide; t: Theme; still?: boolean }) {
  const v = slide.visual;
  if (!v) return null;
  if (v.kind === "emoji")
    return (
      <Enter pop delay={500} still={still} style={{ alignItems: "center" }}>
        <Loop kind="bounce" still={still}>
          <Text style={{ fontSize: 110, lineHeight: 130 }}>{v.emoji}</Text>
        </Loop>
      </Enter>
    );
  if (v.kind === "stack") {
    const shown = Math.min(v.count, 24);
    return (
      <View>
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {Array.from({ length: shown }, (_, i) => (
            <Enter key={i} pop delay={500 + i * 50} still={still}>
              <Text style={{ fontSize: 32, lineHeight: 40 }}>{v.emoji}</Text>
            </Enter>
          ))}
        </View>
        {v.count > shown ? (
          <Enter delay={600 + shown * 50} still={still}>
            <Text className="mt-2 font-display text-2xl font-extrabold" style={{ color: t.accent }}>
              × {retroNumber(v.count)}
            </Text>
          </Enter>
        ) : null}
      </View>
    );
  }
  if (v.kind === "bars") {
    const hi = Math.max(1, ...v.values);
    return (
      <View style={{ height: 170, flexDirection: "row", alignItems: "flex-end", gap: 5 }}>
        {v.values.map((val, i) => (
          <View key={i} style={{ flex: 1, height: "100%", alignItems: "center", justifyContent: "flex-end", gap: 4 }}>
            <View style={{ flex: 1, width: "100%", justifyContent: "flex-end" }}>
              <Bar pct={Math.max(4, (val / hi) * 100)} color={i === v.highlight ? t.accent : t.text} opacity={i === v.highlight ? 1 : 0.25} delay={400 + i * 60} still={still} />
            </View>
            <Text className="text-[11px] font-bold" style={{ color: t.soft }}>
              {v.labels[i]}
            </Text>
          </View>
        ))}
      </View>
    );
  }
  const summary = v.kind === "summary";
  return (
    <View style={summary ? { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", rowGap: 8 } : { gap: 8 }}>
      {v.items.map((it, i) => (
        <Enter key={it.label} pop={summary} delay={500 + i * 120} still={still} style={summary ? { width: "48.5%" } : undefined}>
          <View className="rounded-2xl px-4 py-3" style={{ backgroundColor: `${t.text}24` }}>
            {summary ? (
              <>
                <Text className="font-display text-2xl font-extrabold" style={{ color: t.accent }} numberOfLines={1} adjustsFontSizeToFit>
                  {it.value}
                </Text>
                <Text className="text-xs font-semibold" style={{ color: t.text }}>
                  {it.label}
                </Text>
              </>
            ) : (
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 text-sm font-bold" style={{ color: t.text }} numberOfLines={1}>
                  {it.label}
                </Text>
                <Text className="font-display text-sm font-extrabold" style={{ color: t.accent }}>
                  {it.value}
                </Text>
              </View>
            )}
          </View>
        </Enter>
      ))}
    </View>
  );
}

/** Um story. `still`: versão parada (para virar imagem), `share`: com marca e hashtag no rodapé. */
function Slide({ slide, still, share, height, year, topPad = 84, bottomPad = 120 }: { slide: RetroSlide; still?: boolean; share?: boolean; height: number; year: number; topPad?: number; bottomPad?: number }) {
  const t = RETRO_THEMES[slide.theme];
  const shortTitle = (slide.title?.length ?? 0) <= 5;
  return (
    <View style={{ flex: 1, overflow: "hidden" }}>
      <LinearGradient colors={[t.from, t.to]} start={{ x: 0, y: 0 }} end={{ x: 0.4, y: 1 }} style={{ position: "absolute", inset: 0 }} />
      <Loop kind="float" still={still} style={{ position: "absolute", right: -64, top: 64, width: 250, height: 250, borderRadius: 125, backgroundColor: t.blob, opacity: 0.25 }} />
      <Loop kind="float" delay={1500} still={still} style={{ position: "absolute", left: -64, bottom: -40, width: 200, height: 200, borderRadius: 100, backgroundColor: t.blob, opacity: 0.2 }} />
      <Loop kind="spin" still={still} style={{ position: "absolute", right: -40, bottom: 160, width: 150, height: 150, borderRadius: 75, borderWidth: 14, borderStyle: "dashed", borderColor: t.accent, opacity: 0.2 }} />
      {slide.theme === "festa" && !still ? <Confetti height={height} /> : null}
      {share ? (
        <View style={{ position: "absolute", top: 0, left: 0, right: 0 }}>
          <View style={{ height: 5, backgroundColor: "#009c3b" }} />
          <View style={{ height: 3, backgroundColor: "#ffc72c" }} />
          <View style={{ height: 3, backgroundColor: "#1a3f99" }} />
        </View>
      ) : null}

      <View style={{ flex: 1, paddingHorizontal: 28, paddingTop: topPad, paddingBottom: bottomPad }}>
        {share ? (
          <View style={{ marginBottom: 36 }}>
            <Text className="font-display text-lg font-extrabold" style={{ color: t.text }}>
              BoraTreinar
            </Text>
            <Text className="text-xs font-semibold" style={{ color: t.soft }}>
              Retrospectiva {year}
            </Text>
          </View>
        ) : null}
        <Enter still={still}>
          <Text className="text-xl font-bold leading-snug" style={{ color: t.soft }}>
            {slide.lead}
          </Text>
        </Enter>
        {slide.value != null ? (
          <Enter pop delay={150} still={still} style={{ marginTop: 6 }}>
            <CountUp value={slide.value} still={still} style={{ color: t.accent, ...numberSize(retroNumber(slide.value)) }} />
            {slide.unit ? (
              <Text className="font-display text-4xl font-extrabold leading-tight" style={{ color: t.text }}>
                {slide.unit}
              </Text>
            ) : null}
          </Enter>
        ) : slide.title ? (
          <Enter pop delay={150} still={still} style={{ marginTop: 6 }}>
            <Text
              className="font-display font-extrabold"
              style={{ color: t.accent, fontSize: shortTitle ? 110 : 54, lineHeight: shortTitle ? 120 : 58 }}
              adjustsFontSizeToFit
              numberOfLines={shortTitle ? 1 : 3}
            >
              {slide.title}
            </Text>
          </Enter>
        ) : null}
        <Enter delay={900} still={still} style={{ marginTop: 18 }}>
          <Text className="text-xl font-medium leading-snug" style={{ color: t.text }}>
            {slide.quip}
          </Text>
        </Enter>
        <View style={{ marginTop: "auto", paddingTop: 20 }}>
          <Visual slide={slide} t={t} still={still} />
        </View>
        {share ? (
          <View style={{ marginTop: 28 }}>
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
