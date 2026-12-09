import { useState } from "react";
import { Linking, View } from "react-native";
import { Download, Watch } from "lucide-react-native";
import { callAction } from "~/lib/api";
import { API_URL } from "~/lib/config";
import { Button, Card, FormMessage, Input, PageTitle, Screen, Text } from "~/ui";

/** Conectar o relógio (Wear OS): digita o código de 6 números que aparece nele. */
export default function Relogio() {
  const [code, setCode] = useState("");
  const [state, setState] = useState<{ ok?: string; error?: string } | null>(null);
  const [pending, setPending] = useState(false);

  async function connect() {
    setPending(true);
    setState(null);
    try {
      const r = await callAction<{ ok?: string; error?: string }>("aluno/relogio#connectWatch", code);
      setState(r.result ?? { error: r.error ?? "Não foi possível conectar." });
      if (r.result?.ok) setCode("");
    } catch (e) {
      setState({ error: (e as Error).message });
    } finally {
      setPending(false);
    }
  }

  return (
    <Screen edges={[]}>
      <PageTitle sub="Galaxy Watch e outros relógios com Wear OS: ficha do dia, séries e descanso no pulso.">⌚ Relógio</PageTitle>
      <Card className="mb-4 gap-1">
        <Text className="font-display text-lg font-bold">Como conectar</Text>
        <Text className="text-sm text-muted">1. Instale o BoraTreinar no relógio (veja abaixo).</Text>
        <Text className="text-sm text-muted">2. Abra o app no relógio: ele mostra um código de 6 números.</Text>
        <Text className="text-sm text-muted">3. Digite o código aqui. O relógio entra na sua conta, sem senha.</Text>
      </Card>
      <Card className="mb-4 gap-3">
        <Text className="text-sm font-semibold">Código do relógio</Text>
        <Input
          value={code}
          onChangeText={(v) => setCode(v.replace(/\D/g, "").slice(0, 6))}
          keyboardType="number-pad"
          placeholder="000000"
          maxLength={6}
          accessibilityLabel="Código de 6 números do relógio"
          className="text-center font-display text-3xl tracking-[8px]"
        />
        <FormMessage state={state} />
        <Button size="lg" icon={Watch} loading={pending} disabled={code.length !== 6 || pending} onPress={connect}>
          Conectar relógio
        </Button>
      </Card>
      <Card className="gap-2">
        <Text className="font-display text-lg font-bold">Instalar no relógio</Text>
        <Text className="text-sm text-muted">
          Enquanto o app não está na Play Store: no relógio, ative Opções do desenvolvedor → Depuração ADB e Depurar via Wi‑Fi. No celular, use o Bugjaeger ou o Wear
          Installer 2 para enviar o arquivo baixado abaixo.
        </Text>
        <View className="self-start">
          <Button variant="ghost" icon={Download} onPress={() => void Linking.openURL(`${API_URL}/api/app/baixar-relogio`)}>
            Baixar o app do relógio
          </Button>
        </View>
      </Card>
    </Screen>
  );
}
