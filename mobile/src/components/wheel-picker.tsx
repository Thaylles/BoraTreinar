import React, { useEffect, useRef } from "react";
import { Pressable, ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import * as Haptics from "expo-haptics";
import { nearestIndex } from "@/lib/wheel";
import { Text } from "~/ui";
import { cx as cn } from "~/ui/cn";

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
  const ref = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const offset = useRef(0);
  const selected = nearestIndex(options, value);

  // Posiciona no valor atual ao abrir e quando ele muda por fora (ex.: digitado).
  useEffect(() => {
    if (Math.abs(offset.current - selected * ROW) > ROW / 2) {
      ref.current?.scrollTo({ y: selected * ROW, animated: false });
      offset.current = selected * ROW;
    }
  }, [selected]);

  function settle(e: NativeSyntheticEvent<NativeScrollEvent>) {
    const y = e.nativeEvent.contentOffset.y;
    offset.current = y;
    const i = Math.max(0, Math.min(options.length - 1, Math.round(y / ROW)));
    if (options[i] !== value) {
      void Haptics.selectionAsync().catch(() => {});
      onChange(options[i]);
    }
  }

  return (
    <View style={{ height: ROW * VISIBLE }} accessibilityLabel={label}>
      <View pointerEvents="none" className="absolute inset-x-1 rounded-xl border border-bandeira-500/50 bg-bandeira-500/10" style={{ top: ROW * 2, height: ROW }} />
      <ScrollView
        ref={ref}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: selected * ROW }}
        contentContainerStyle={{ paddingVertical: ROW * 2 }}
        onMomentumScrollEnd={settle}
        onScrollEndDrag={(e) => {
          // Sem impulso (soltou parado): não haverá onMomentumScrollEnd.
          if (Math.abs(e.nativeEvent.velocity?.y ?? 0) < 0.05) settle(e);
        }}
      >
        {options.map((o, i) => (
          <Pressable
            key={o}
            onPress={() => {
              ref.current?.scrollTo({ y: i * ROW, animated: true });
              offset.current = i * ROW;
              onChange(o);
            }}
            accessibilityRole="button"
            accessibilityState={{ selected: i === selected }}
            style={{ height: ROW }}
            className="items-center justify-center"
          >
            <Text className={cn("font-display", i === selected ? "text-2xl font-extrabold" : Math.abs(i - selected) === 1 ? "text-lg font-semibold text-muted" : "text-base text-muted opacity-60")}>
              {format(o)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
