import React, { useEffect, useRef } from "react";
import { Pressable, ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import * as Haptics from "expo-haptics";
import { nearestIndex } from "@/lib/wheel";
import { Text } from "~/ui";
import { cx as cn } from "~/ui/cn";

const ROW = 48; // alvo de toque mínimo no Android (MASTER)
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
      <View pointerEvents="none" className="absolute inset-x-1 rounded-xl border border-bandeira-500/50 bg-bandeira-500/10" style={{ top: ROW * PAD, height: ROW }} />
      {unit ? (
        <View pointerEvents="none" className="absolute right-3 justify-center" style={{ top: ROW * PAD, height: ROW, zIndex: 1 }}>
          <Text className="text-xs font-semibold uppercase text-muted">{unit}</Text>
        </View>
      ) : null}
      <ScrollView
        ref={ref}
        nestedScrollEnabled
        showsVerticalScrollIndicator={false}
        snapToInterval={ROW}
        decelerationRate="fast"
        contentOffset={{ x: 0, y: selected * ROW }}
        contentContainerStyle={{ paddingVertical: ROW * PAD }}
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
            <Text className={cn("font-display", i === selected ? "text-lg font-extrabold" : Math.abs(i - selected) === 1 ? "text-sm font-semibold text-muted" : "text-sm text-muted opacity-60")}>
              {format(o)}
            </Text>
          </Pressable>
        ))}
      </ScrollView>
    </View>
  );
}
