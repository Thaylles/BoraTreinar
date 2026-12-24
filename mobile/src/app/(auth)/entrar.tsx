import { useState } from "react";
import { Pressable, View } from "react-native";
import { Link, type Href } from "expo-router";
import { ArrowRight } from "lucide-react-native";
import { friendlyError } from "@/lib/errors";
import { AuthCard } from "~/components/auth-card";
import { supabase } from "~/lib/supabase";
import { Alert, Button, Text, useTheme } from "~/ui";
import { TextField } from "~/ui/forms";

/** Um dos dois caminhos de cadastro (igual à página inicial do site): Personal em verde, Aluno em amarelo. */
function PathButton({ href, title, hint, personal }: { href: Href; title: string; hint: string; personal?: boolean }) {
  const t = useTheme();
  const fg = personal ? "#fff" : t.anil900;
  return (
    <Link href={href} asChild>
      <Pressable
        accessibilityRole="link"
        accessibilityLabel={`${title}: ${hint}`}
        className={`min-h-16 flex-row items-center gap-3 rounded-2xl px-4 py-3 active:opacity-80 ${personal ? "bg-bandeira-600" : "bg-ipe-500"}`}
      >
        <View className="flex-1">
          <Text className="font-display text-lg font-bold" style={{ color: fg }}>
            {title}
          </Text>
          <Text className="text-sm" style={{ color: fg, opacity: 0.9 }}>
            {hint}
          </Text>
        </View>
        <ArrowRight color={fg} size={22} />
      </Pressable>
    </Link>
  );
}

export default function EntrarScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function signIn() {
    setPending(true);
    setError(null);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setPending(false);
    if (error)
      setError(
        error.status === 0 || error.name === "AuthRetryableFetchError" || /fetch|network/i.test(error.message)
          ? "Sem conexão com a internet. Confira o Wi-Fi ou os dados móveis e tente de novo."
          : friendlyError(error.message),
      );
    // Com a sessão criada, o layout raiz abre a área de cada papel.
  }

  return (
    <AuthCard>
      <View>
        <Text className="font-display text-3xl font-extrabold">Bora treinar!</Text>
        <Text className="text-muted">Entre com seu e-mail e senha.</Text>
      </View>
      <TextField label="E-mail" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" autoComplete="email" textContentType="emailAddress" />
      <TextField label="Senha" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" textContentType="password" onSubmitEditing={signIn} />
      <Link href="/recuperar-senha" className="self-end">
        <Text className="text-sm font-semibold text-anil-700 dark:text-ipe-500">Esqueci minha senha</Text>
      </Link>
      {error ? <Alert>{error}</Alert> : null}
      <Button size="lg" onPress={signIn} loading={pending} disabled={!email || !password}>
        {pending ? "Entrando…" : "Entrar"}
      </Button>
      <View className="gap-3 border-t border-border pt-5">
        <Text className="text-center font-display text-lg font-bold">Ainda não tem conta?</Text>
        <PathButton href="/cadastro" title="Sou Personal" hint="Montar fichas e cuidar dos alunos" personal />
        <PathButton href={{ pathname: "/cadastro", params: { tipo: "aluno" } }} title="Sou Aluno" hint="Criar conta grátis" />
        <Text className="text-center text-sm text-muted">Grátis para o aluno. O plano é do Personal.</Text>
      </View>
    </AuthCard>
  );
}
