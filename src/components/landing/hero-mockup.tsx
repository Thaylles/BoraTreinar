import Image from "next/image";
import { WatchMock } from "./watch-mock";

/** Celular com print real do app. A imagem é cortada antes da legenda do vídeo. */
function Phone({ src, alt, label, labelClass, className = "", priority = false }: {
  src: string;
  alt: string;
  label: string;
  labelClass: string;
  className?: string;
  priority?: boolean;
}) {
  return (
    <figure className={`absolute ${className}`}>
      <div className="overflow-hidden rounded-[2rem] border-[6px] border-anil-900 bg-anil-900 shadow-2xl dark:ring-1 dark:ring-white/15">
        <div className="relative aspect-[390/615] w-full">
          <Image src={src} alt={alt} fill priority={priority} sizes="(min-width: 1024px) 240px, 200px" className="object-cover object-top" />
        </div>
      </div>
      <figcaption className={`absolute -top-3 left-4 rounded-full px-3 py-1 text-xs font-bold shadow-md ${labelClass}`}>
        {label}
      </figcaption>
    </figure>
  );
}

/** Topo: o celular do Personal, o do aluno e o relógio, um sobre o outro. */
export function HeroMockup() {
  return (
    <div className="relative mx-auto h-[400px] w-full max-w-[340px] sm:h-[460px] sm:max-w-[400px] lg:h-[520px] lg:max-w-[440px]">
      <Phone
        src="/demo/personal.jpg"
        alt="Tela inicial do Personal no app: alunos ativos, convites e atalhos para agenda e relatórios"
        label="Personal"
        labelClass="bg-bandeira-600 text-white"
        priority
        className="top-6 left-0 w-[52%] -rotate-6 motion-safe:animate-[retro-up_0.7s_cubic-bezier(0.2,0.8,0.2,1)_0.15s_both]"
      />
      <Phone
        src="/demo/aluno.jpg"
        alt="Tela inicial do aluno no app: meta da semana e as fichas Treino A e Treino B"
        label="Aluno"
        labelClass="bg-ipe-500 text-anil-900"
        priority
        className="top-0 right-[6%] w-[54%] rotate-3 motion-safe:animate-[retro-up_0.7s_cubic-bezier(0.2,0.8,0.2,1)_0.3s_both]"
      />
      <div className="absolute right-0 bottom-0 origin-bottom-right scale-[0.72] sm:scale-[0.82] lg:scale-100 motion-safe:animate-[retro-pop_0.7s_cubic-bezier(0.2,0.8,0.2,1)_0.6s_both]">
        <WatchMock className="rotate-[8deg]" />
      </div>
    </div>
  );
}
