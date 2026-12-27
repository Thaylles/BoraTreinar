import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendEmail } from "@/lib/email";
import { appUrl } from "@/lib/env";
import { WELCOME_SINCE, welcomeDue, welcomeEmail, type WelcomeKind } from "@/lib/welcome-email";

type Admin = ReturnType<typeof createAdminClient>;
const DAY = 86_400_000;

/**
 * Manda o e-mail de boas-vindas que a conta deve receber agora, se houver. Pode ser chamada várias
 * vezes: a marca em onboarding_emails é gravada antes do envio e só a primeira chamada envia.
 * Nunca lança erro: o cadastro e o login não podem falhar por causa do e-mail.
 */
export async function sendWelcomeOnce(userId: string, admin?: Admin): Promise<WelcomeKind | null> {
  if (!process.env.SUPABASE_SERVICE_ROLE_KEY) return null;
  try {
    const db = admin ?? createAdminClient();
    const [{ data: profile }, { data: sent }, { data: links }] = await Promise.all([
      db.from("profiles").select("role, full_name, created_at").eq("id", userId).maybeSingle(),
      db.from("onboarding_emails").select("kind").eq("user_id", userId),
      db.from("personal_students").select("personal_id, student_id, role").eq("status", "ativo").or(`personal_id.eq.${userId},student_id.eq.${userId}`).limit(20),
    ]);
    // Sem a lista do que já foi mandado (erro de leitura), não arrisca repetir.
    if (!profile || !sent) return null;
    const account = {
      role: profile.role,
      createdAt: profile.created_at,
      confirmed: true,
      hasStudent: (links ?? []).some((l) => l.personal_id === userId),
      sent: sent.map((s) => s.kind as WelcomeKind),
    };
    if (!welcomeDue(account, Date.now())) return null;

    const { data: auth } = await db.auth.admin.getUserById(userId);
    const email = auth.user?.email;
    const kind = welcomeDue({ ...account, confirmed: Boolean(auth.user?.email_confirmed_at) }, Date.now());
    if (!email || !kind) return null;

    const coachLinks = (links ?? []).filter((l) => l.student_id === userId);
    const coachId = (coachLinks.find((l) => l.role === "responsavel") ?? coachLinks[0])?.personal_id;
    const { data: coach } = coachId ? await db.from("profiles").select("full_name").eq("id", coachId).maybeSingle() : { data: null };
    const { subject, html } = welcomeEmail(kind, { fullName: profile.full_name, appUrl, personalName: coach?.full_name });

    const { data: claimed } = await db
      .from("onboarding_emails")
      .upsert({ user_id: userId, kind }, { onConflict: "user_id,kind", ignoreDuplicates: true })
      .select("kind");
    if (!claimed?.length) return null; // outra chamada já está enviando
    if (await sendEmail(email, subject, html)) return kind;
    // Não saiu: libera a marca para o cron do dia seguinte tentar de novo.
    await db.from("onboarding_emails").delete().eq("user_id", userId).eq("kind", kind);
    return null;
  } catch (e) {
    console.error("Falha no e-mail de boas-vindas:", e instanceof Error ? e.message : e);
    return null;
  }
}

/** Cron diário: lembrete do 2º dia do Personal e boas-vindas que não saíram na hora. */
export async function sendWelcomeSweep(admin: Admin, limit = 50): Promise<number> {
  const since = new Date(Math.max(WELCOME_SINCE, Date.now() - 8 * DAY)).toISOString();
  const { data: accounts } = await admin.from("profiles").select("id, role, created_at").in("role", ["personal", "aluno"]).gte("created_at", since).order("created_at").limit(500);
  const { data: sent } = await admin.from("onboarding_emails").select("user_id, kind").gte("sent_at", since).limit(1000);
  if (!accounts?.length || !sent) return 0;
  // Triagem em memória; sendWelcomeOnce confere de novo (e-mail confirmado, aluno ativo) só para quem sobrou.
  const due = accounts.filter((a) =>
    welcomeDue(
      { role: a.role, createdAt: a.created_at, confirmed: true, hasStudent: false, sent: sent.filter((x) => x.user_id === a.id).map((x) => x.kind as WelcomeKind) },
      Date.now(),
    ),
  );
  let count = 0;
  // O Gmail tem limite de envios por dia: o que passar do limite fica para o dia seguinte.
  for (const { id } of due.slice(0, limit)) if (await sendWelcomeOnce(id, admin)) count++;
  return count;
}
