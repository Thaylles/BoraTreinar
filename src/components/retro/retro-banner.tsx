import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { retroBannerYear } from "@/lib/retro";
import { spDateKey } from "@/lib/week";

/** "Sua retrospectiva chegou": na tela de início de 28/12 até o fim de janeiro. */
export function RetroBanner() {
  const year = retroBannerYear(spDateKey());
  if (year == null) return null;
  return (
    <Link
      href="/aluno/retrospectiva"
      className="group relative mb-6 flex items-center gap-4 overflow-hidden rounded-3xl bg-gradient-to-br from-bandeira-500 via-bandeira-600 to-anil-700 p-5 text-white shadow-lg"
    >
      <span aria-hidden className="retro-float absolute -right-6 -top-8 size-28 rounded-full bg-ipe-500/40" />
      <span aria-hidden className="retro-bounce relative text-5xl leading-none">
        🎉
      </span>
      <span className="relative min-w-0 flex-1">
        <span className="block font-display text-2xl font-extrabold leading-tight">Sua retrospectiva chegou!</span>
        <span className="mt-0.5 block text-sm text-white/85">Seu {year} em stories, prontos para compartilhar. 🇧🇷</span>
      </span>
      <ChevronRight className="relative size-6 shrink-0 transition group-hover:translate-x-1" aria-hidden />
    </Link>
  );
}
