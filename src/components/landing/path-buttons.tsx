import Link from "next/link";
import { ArrowRight } from "lucide-react";

const PATHS = [
  {
    href: "/cadastro",
    title: "Sou Personal",
    hint: "Montar fichas e cuidar dos alunos",
    className:
      "bg-bandeira-600 text-white shadow-bandeira-700/25 hover:bg-bandeira-700",
    hintClass: "text-white/90",
    arrowClass: "bg-white/15",
  },
  {
    href: "/cadastro?tipo=aluno",
    title: "Sou Aluno",
    hint: "Criar conta grátis",
    className: "bg-ipe-500 text-anil-900 shadow-ipe-600/25 hover:bg-ipe-400",
    hintClass: "text-anil-900/80",
    arrowClass: "bg-anil-900/10",
  },
] as const;

/** Os dois caminhos da página: Personal (verde) e Aluno (amarelo). */
export function PathButtons({ className = "" }: { className?: string }) {
  return (
    <div className={`grid gap-3 sm:grid-cols-2 ${className}`}>
      {PATHS.map((p) => (
        <Link
          key={p.href}
          href={p.href}
          className={`group flex min-h-[5.5rem] items-center justify-between gap-3 cursor-pointer rounded-3xl px-5 py-4 text-left shadow-lg transition duration-200 motion-safe:hover:-translate-y-0.5 ${p.className}`}
        >
          <span className="min-w-0">
            <span className="block font-display text-2xl font-extrabold leading-tight">{p.title}</span>
            <span className={`mt-0.5 block text-sm font-medium leading-snug ${p.hintClass}`}>{p.hint}</span>
          </span>
          <span
            aria-hidden
            className={`inline-flex size-10 shrink-0 items-center justify-center rounded-full transition duration-200 motion-safe:group-hover:translate-x-0.5 ${p.arrowClass}`}
          >
            <ArrowRight className="size-5" />
          </span>
        </Link>
      ))}
    </div>
  );
}
