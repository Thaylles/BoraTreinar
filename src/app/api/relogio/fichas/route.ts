import { NextResponse } from "next/server";
import { watchUser } from "@/lib/watch-server";
import { nextPlan } from "@/lib/schedule";

/** Relógio: fichas ativas do aluno, a sugerida (há mais tempo sem treinar) primeiro. */
export async function GET() {
  const auth = await watchUser();
  if (!auth) return NextResponse.json({ error: "Conecte o relógio de novo." }, { status: 401 });
  const { supabase, userId } = auth;
  const [{ data: plans }, { data: recent }, { data: profile }] = await Promise.all([
    supabase
      .from("workout_plans")
      .select("id, name, goal, items:workout_plan_items(count)")
      .eq("student_id", userId)
      .is("archived_at", null)
      .order("name"),
    supabase
      .from("workout_sessions")
      .select("plan_id, started_at")
      .eq("student_id", userId)
      .not("plan_id", "is", null)
      .order("started_at", { ascending: false })
      .limit(200),
    supabase.from("profiles").select("full_name").eq("id", userId).maybeSingle(),
  ]);
  const lastTrained = new Map<string, string>();
  for (const r of recent ?? []) if (r.plan_id && !lastTrained.has(r.plan_id)) lastTrained.set(r.plan_id, r.started_at);
  const suggested = nextPlan(plans ?? [], lastTrained);
  const list = (plans ?? [])
    .map((p) => ({
      id: p.id,
      name: p.name,
      exercises: (p.items as unknown as { count: number }[])?.[0]?.count ?? 0,
      lastTrained: lastTrained.get(p.id) ?? null,
      suggested: p.id === suggested?.id,
    }))
    .filter((p) => p.exercises > 0)
    .sort((a, b) => Number(b.suggested) - Number(a.suggested));
  return NextResponse.json({ name: profile?.full_name ?? null, plans: list }, { headers: { "cache-control": "no-store" } });
}
