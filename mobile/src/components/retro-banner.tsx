import { useEffect, useRef } from "react";
import { AccessibilityInfo, Animated, Easing, Pressable, View } from "react-native";
import { router } from "expo-router";
import { LinearGradient } from "expo-linear-gradient";
import { ChevronRight } from "lucide-react-native";
import { retroBannerYear } from "@/lib/retro";
import { spDateKey } from "@/lib/week";
import { Text } from "~/ui";

/** "Sua retrospectiva chegou": na tela de início de 28/12 até o fim de janeiro. */
export function RetroBanner() {
  const year = retroBannerYear(spDateKey());
  const v = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (year == null) return;
    let a: Animated.CompositeAnimation | null = null;
    void AccessibilityInfo.isReduceMotionEnabled().then((calm) => {
      if (calm) return;
      a = Animated.loop(
        Animated.sequence([
          Animated.timing(v, { toValue: 1, duration: 450, easing: Easing.out(Easing.quad), useNativeDriver: true }),
          Animated.timing(v, { toValue: 0, duration: 450, easing: Easing.in(Easing.quad), useNativeDriver: true }),
          Animated.delay(900),
        ]),
      );
      a.start();
    });
    return () => a?.stop();
  }, [v, year]);
  if (year == null) return null;
  return (
    <Pressable onPress={() => router.push("/aluno/retrospectiva")} className="mb-6 active:opacity-90" accessibilityRole="button">
      <View className="overflow-hidden rounded-3xl">
        <LinearGradient colors={["#009c3b", "#008633", "#002776"]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={{ position: "absolute", inset: 0 }} />
        <View style={{ position: "absolute", right: -24, top: -32, width: 112, height: 112, borderRadius: 56, backgroundColor: "rgba(255,199,44,.4)" }} />
        <View className="flex-row items-center gap-4 p-5">
          <Animated.View style={{ transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [0, -10] }) }, { rotate: v.interpolate({ inputRange: [0, 1], outputRange: ["0deg", "-8deg"] }) }] }}>
            <Text style={{ fontSize: 44, lineHeight: 52 }}>🎉</Text>
          </Animated.View>
          <View className="min-w-0 flex-1">
            <Text className="font-display text-2xl font-extrabold leading-tight text-white">Sua retrospectiva chegou!</Text>
            <Text className="mt-0.5 text-sm text-white/85">Seu {year} em stories, prontos para compartilhar. 🇧🇷</Text>
          </View>
          <ChevronRight size={24} color="#fff" />
        </View>
      </View>
    </Pressable>
  );
}
