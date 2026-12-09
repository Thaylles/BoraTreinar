import { NextResponse, type NextRequest } from "next/server";
import { watchUser } from "@/lib/watch-server";
import { loadRunnerForPlan } from "@/lib/runner-server";
import { watchExercise } from "@/lib/watch";

/** Relógio: exercícios da ficha (?id=), com as séries da última vez. */
export async function GET(req: NextRequest) {
  const auth = await watchUser();
  if (!auth) return NextResponse.json({ error: "Conecte o relógio de novo." }, { status: 401 });
  const id = req.nextUrl.searchParams.get("id") ?? "";
  const runner = id ? await loadRunnerForPlan(id, auth.userId) : null;
  if (!runner) return NextResponse.json({ error: "Ficha não encontrada." }, { status: 404 });
  return NextResponse.json(
    { planId: runner.plan.id, planName: runner.plan.name, exercises: runner.exercises.map(watchExercise) },
    { headers: { "cache-control": "no-store" } },
  );
}
