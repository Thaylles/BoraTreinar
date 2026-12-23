import type { Metadata } from "next";
import Link from "next/link";
import { Gift } from "lucide-react";
import { RetroStories } from "@/components/retro/stories";
import { homeFor, requireRole } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { buildRetro, retroDemo, retroYear, type RetroRaw } from "@/lib/retro";
import { spDateKey } from "@/lib/week";

export const metadata: Metadata = { title: "Sua retrospectiva" };

/**
 * Retrospectiva do ano em stories, para alunos e Personais (a função do banco devolve os números de cada um).
 * Abre no dia 28/12. O admin vê antes: `?demo=aluno|personal` (números de exemplo) ou os dados reais.
 */
export default async function RetrospectivaPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const [{ profile }, sp] = await Promise.all([requireRole("aluno"), searchParams]);
  const admin = profile.role === "admin";
  const exitHref = homeFor(profile.role);
  const today = spDateKey();
  const open = retroYear(today);
  const year = open ?? Number(today.slice(0, 4));

  if (admin && (sp.demo === "aluno" || sp.demo === "personal")) {
    return <RetroStories retro={buildRetro(retroDemo(sp.demo, year))} exitHref={exitHref} />;
  }

  if (open == null && !admin) {
    return (
      <div className="mx-auto max-w-md py-16 text-center">
        <Gift className="mx-auto size-14 text-ipe-500" aria-hidden />
        <h1 className="mt-4 font-display text-3xl font-extrabold">Tá quase! 🎁</h1>
        <p className="mt-2 text-muted">
          Sua retrospectiva {year} chega no dia 28/12. Até lá, cada treino conta: bora caprichar no fim de ano!
        </p>
        <Link href={exitHref} className="mt-6 inline-block font-bold text-bandeira-600 underline-offset-4 hover:underline">
          Voltar para o início
        </Link>
      </div>
    );
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("year_review", { p_year: year });
  const raw = (data ?? { year, name: profile.full_name, role: profile.role, student: null, personal: null }) as unknown as RetroRaw;
  return <RetroStories retro={buildRetro(raw)} exitHref={exitHref} />;
}
