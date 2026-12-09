"use server";

import { createClient } from "@/lib/supabase/server";
import { confirmPairing } from "@/lib/watch-server";

/** Conecta o relógio (Wear OS) à conta logada com o código de 6 dígitos que ele mostra. */
export async function connectWatch(code: string): Promise<{ ok?: string; error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "Entre na sua conta para conectar o relógio." };
  const r = await confirmPairing(user.id, String(code ?? "").replace(/\D/g, "").slice(0, 6));
  return r.error ? { error: r.error } : { ok: "Relógio conectado! ⌚ Ele já mostra suas fichas." };
}
