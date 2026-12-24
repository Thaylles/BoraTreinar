/** Relógio desenhado em CSS: tela redonda com a série atual do treino. */
export function WatchMock({ className = "" }: { className?: string }) {
  return (
    <div
      className={`relative flex flex-col items-center ${className}`}
      role="img"
      aria-label="Relógio mostrando o treino: Supino reto, série 2 de 4, 40 kg"
    >
      {/* pulseira de cima */}
      <span className="h-6 w-[58%] rounded-t-2xl bg-anil-700" />
      <span className="relative">
        {/* caixa */}
        <span className="relative block size-36 rounded-full bg-anil-900 p-2 shadow-2xl ring-4 ring-[#c9ced8] dark:ring-[#56627a]">
          {/* anel de progresso: 2 de 4 séries */}
          <span
            className="block size-full rounded-full p-[5px]"
            style={{ background: "conic-gradient(#009c3b 0 50%, rgba(255,255,255,0.14) 50% 100%)" }}
          >
            <span className="flex size-full flex-col items-center justify-center rounded-full bg-black text-center leading-none">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-white/70">Supino reto</span>
              <span className="mt-1.5 text-xs font-bold text-white">Série 2 de 4</span>
              <span className="mt-1 font-display text-3xl font-extrabold text-ipe-500">40 kg</span>
            </span>
          </span>
        </span>
        {/* coroa */}
        <span className="absolute top-1/2 -right-2 h-7 w-2.5 -translate-y-1/2 rounded-r-md bg-[#c9ced8] dark:bg-[#56627a]" />
      </span>
      {/* pulseira de baixo */}
      <span className="h-6 w-[58%] rounded-b-2xl bg-anil-700" />
    </div>
  );
}
