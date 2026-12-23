import { View } from "react-native";
import { router, Stack, useLocalSearchParams } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { buildRetro, retroDemo, retroYear, type RetroRaw } from "@/lib/retro";
import { spDateKey } from "@/lib/week";
import { useData } from "~/lib/data";
import { homeFor, useProfile } from "~/lib/session";
import { supabase } from "~/lib/supabase";
import { Button, Loading, Text } from "~/ui";
import { RetroStories } from "~/components/retro-stories";

/**
 * Retrospectiva do ano em stories (alunos e Personais). Abre no dia 28/12.
 * O admin vê antes: `?demo=aluno|personal` (números de exemplo) ou os dados reais.
 */
export default function RetrospectivaScreen() {
  const profile = useProfile();
  const sp = useLocalSearchParams<{ demo?: string }>();
  const admin = profile.role === "admin";
  const today = spDateKey();
  const open = retroYear(today);
  const year = open ?? Number(today.slice(0, 4));
  const demo = admin && (sp.demo === "aluno" || sp.demo === "personal") ? sp.demo : null;
  const allowed = open != null || admin;
  const close = () => (router.canGoBack() ? router.back() : router.replace(homeFor(profile.role)));

  const q = useData(
    ["year_review", profile.id, year],
    async () => {
      const { data, error } = await supabase.rpc("year_review", { p_year: year });
      if (error) throw error;
      return (data ?? { year, name: profile.full_name, role: profile.role, student: null, personal: null }) as unknown as RetroRaw;
    },
    { enabled: allowed && !demo },
  );

  const header = <Stack.Screen options={{ headerShown: false, animation: "fade" }} />;

  if (!allowed) {
    return (
      <View className="flex-1 items-center justify-center gap-3 bg-background px-8">
        <Stack.Screen options={{ title: "Retrospectiva" }} />
        <Text style={{ fontSize: 56 }}>🎁</Text>
        <Text className="text-center font-display text-3xl font-extrabold">Tá quase!</Text>
        <Text className="text-center text-muted">Sua retrospectiva {year} chega no dia 28/12. Até lá, cada treino conta: bora caprichar no fim de ano!</Text>
        <Button onPress={close}>Voltar</Button>
      </View>
    );
  }

  const raw = demo ? retroDemo(demo, year) : q.data;
  if (!raw) {
    return (
      <View className="flex-1 bg-background">
        {header}
        {q.isError ? (
          <View className="flex-1 items-center justify-center gap-3 px-8">
            <Text className="text-center">Não deu para carregar sua retrospectiva. Confira a internet e tente de novo.</Text>
            <Button onPress={() => void q.refetch()}>Tentar de novo</Button>
          </View>
        ) : (
          <Loading label="Preparando sua retrospectiva… 🎉" />
        )}
      </View>
    );
  }

  return (
    <View style={{ flex: 1 }}>
      {header}
      <StatusBar style="light" />
      <RetroStories retro={buildRetro(raw)} onClose={close} />
    </View>
  );
}
