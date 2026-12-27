import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { watchUser } from "@/lib/watch-server";
import { watchPayload } from "@/lib/watch";
import { friendlyError } from "@/lib/errors";

/** Relógio: salva o treino feito no pulso (o mesmo salvamento do site e do app). */
export async function POST(req: Request) {
  const auth = await watchUser();
  if (!auth) return NextResponse.json({ error: "Conecte o relógio de novo." }, { status: 401 });
  const payload = watchPayload(await req.json().catch(() => null), auth.userId);
  if (!payload) return NextResponse.json({ error: "Treino inválido." }, { status: 400 });
  const { data, error } = await auth.supabase.rpc("save_workout_session", { p: payload });
  if (error) return NextResponse.json({ error: friendlyError(error.message) }, { status: 400 });
  revalidatePath("/aluno", "layout");
  revalidatePath("/personal", "layout");
  // kcal: calorias gravadas pelo banco (null sem pesagem recente). O relógio antigo ignora o campo.
  const r = data as { id: string; prs: string[]; kcal?: number | null };
  return NextResponse.json({ id: r.id, prs: r.prs ?? [], kcal: r.kcal ?? null });
}
