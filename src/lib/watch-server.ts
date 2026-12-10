import "server-only";
import { createHash, randomBytes, randomInt } from "node:crypto";
import { createClient as createSupabase } from "@supabase/supabase-js";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

/** Relógio pede um código: 6 dígitos (o que a pessoa digita) + segredo (só o relógio sabe). */
export async function createPairing(): Promise<{ code: string; secret: string; expiresIn: number }> {
  const db = createAdminClient();
  await db.from("watch_pairings").delete().lt("expires_at", new Date().toISOString());
  const secret = randomBytes(32).toString("base64url");
  for (let i = 0; i < 5; i++) {
    const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
    const { error } = await db.from("watch_pairings").insert({ code, secret_hash: sha256(secret) });
    if (!error) return { code, secret, expiresIn: 600 };
  }
  throw new Error("Não foi possível gerar o código. Tente de novo.");
}

/** Relógio consulta o código: devolve a sessão uma vez só (e apaga) quando a pessoa confirmou. */
export async function claimPairing(code: string, secret: string) {
  const db = createAdminClient();
  const { data } = await db.from("watch_pairings").select("*").eq("code", code).maybeSingle();
  if (!data || data.secret_hash !== sha256(secret)) return { status: "invalido" as const };
  if (Date.parse(data.expires_at) < Date.now()) {
    await db.from("watch_pairings").delete().eq("code", code);
    return { status: "expirado" as const };
  }
  if (!data.user_id || !data.access_token || !data.refresh_token) return { status: "aguardando" as const };
  await db.from("watch_pairings").delete().eq("code", code);
  const { data: profile } = await db.from("profiles").select("full_name").eq("id", data.user_id).maybeSingle();
  return {
    status: "ok" as const,
    accessToken: data.access_token,
    refreshToken: data.refresh_token,
    userId: data.user_id,
    name: profile?.full_name ?? null,
  };
}

/**
 * A pessoa (logada no app/site) digita o código do relógio: o servidor cria uma sessão
 * própria do relógio (como um novo login dela), sem senha, e deixa para o relógio buscar.
 */
export async function confirmPairing(userId: string, code: string): Promise<{ error?: string }> {
  if (!/^\d{6}$/.test(code)) return { error: "Digite os 6 números que aparecem no relógio." };
  const db = createAdminClient();
  const { data: row } = await db.from("watch_pairings").select("code, user_id, expires_at").eq("code", code).maybeSingle();
  if (!row || Date.parse(row.expires_at) < Date.now()) return { error: "Código não encontrado ou vencido. Abra o app no relógio para gerar outro." };
  if (row.user_id) return { error: "Este código já foi usado. Gere outro no relógio." };

  const { data: u, error: ue } = await db.auth.admin.getUserById(userId);
  const email = u?.user?.email;
  if (ue || !email) return { error: "Não foi possível conectar o relógio a esta conta." };
  const { data: link, error: le } = await db.auth.admin.generateLink({ type: "magiclink", email });
  const hashed = link?.properties?.hashed_token;
  if (le || !hashed) return { error: "Não foi possível conectar o relógio agora. Tente de novo." };
  const anon = createSupabase(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: v, error: ve } = await anon.auth.verifyOtp({ type: "magiclink", token_hash: hashed });
  if (ve || !v.session) return { error: "Não foi possível conectar o relógio agora. Tente de novo." };
  const { error } = await db
    .from("watch_pairings")
    .update({ user_id: userId, access_token: v.session.access_token, refresh_token: v.session.refresh_token })
    .eq("code", code)
    .is("user_id", null);
  if (error) return { error: "Não foi possível conectar o relógio agora. Tente de novo." };
  return {};
}

/** Usuário do relógio (token de acesso no "Authorization: Bearer"). */
export async function watchUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return user ? { supabase, userId: user.id } : null;
}
