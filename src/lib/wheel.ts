/** Roleta de carga e repetições na execução do treino (funções puras). */

const MACHINE = /smith|m[aá]quina|polia|cabo|cross ?over|cadeira|mesa flexora|leg press|hack|graviton|articulad|voador|peck|pec deck|banco romano|aparelho|esteira|bicicleta|el[ií]ptico/i;
const FREE = /halter|\bbarra\b|anilha|kettle|peso livre|\blivre\b|\bez\b|\bw\b|landmine|medicine ball|bola/i;

/** Peso livre (halter, barra, anilha, kettlebell…) sobe de 1 em 1 kg; máquinas, de 2,5 em 2,5 kg. */
export function isFreeWeight(name: string): boolean {
  if (/barra fixa/i.test(name)) return true;
  if (MACHINE.test(name)) return false;
  return FREE.test(name);
}

export const loadStep = (name: string): number => (isFreeWeight(name) ? 1 : 2.5);

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * Valores da roleta de carga: 0 até o máximo, no passo do equipamento.
 * A carga atual entra na lista mesmo fora do passo (ex.: 61,3 kg digitado ou de um treino antigo).
 */
export function loadOptions(current: number | null, step: number): number[] {
  const max = Math.max(step === 1 ? 200 : 500, Math.ceil(((current ?? 0) + step * 10) / step) * step);
  const out: number[] = [];
  for (let v = 0; v <= max + 1e-9; v += step) out.push(round2(v));
  if (current != null && Number.isFinite(current) && current >= 0 && !out.some((v) => Math.abs(v - current) < 1e-9)) {
    out.push(round2(current));
    out.sort((a, b) => a - b);
  }
  return out;
}

/** Repetições: 0 a 60 (ou mais, se já houver um valor maior). */
export function repsOptions(current: number | null): number[] {
  const max = Math.max(60, current ?? 0);
  return Array.from({ length: max + 1 }, (_, i) => i);
}

/** Índice do valor mais próximo na lista (para posicionar a roleta). */
export function nearestIndex(options: number[], value: number | null): number {
  if (!options.length) return 0;
  if (value == null || !Number.isFinite(value)) return 0;
  let best = 0;
  for (let i = 1; i < options.length; i++) if (Math.abs(options[i] - value) < Math.abs(options[best] - value)) best = i;
  return best;
}
