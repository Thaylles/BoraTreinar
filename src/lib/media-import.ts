/** Importação em lote de execuções (GIF/vídeo) pelo admin: funções puras. */
import { MUSCLE_GROUPS, type MuscleGroup } from "./catalog.ts";
import { mediaKey } from "./exercise-media.ts";

/** Nome "limpo" a partir do arquivo: sem extensão, código no começo, "(1)" e hífens. */
export function fileBaseName(file: string): string {
  return file
    .replace(/\.[a-z0-9]{2,4}$/i, "")
    .replace(/^\s*\d{2,5}\s*[-–_.]\s*/, "")
    .replace(/\s*\(\d+\)\s*$/, "")
    .replace(/[-_]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** "SUPINO RETO" / "supino reto" → "Supino reto" (nome do catálogo). */
export function prettyName(s: string): string {
  const t = s.trim().toLowerCase();
  return (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 80);
}

const GROUP_WORDS: [RegExp, MuscleGroup][] = [
  [/peit/i, "peito"],
  [/costa|eretor|espinha|lombar/i, "costas"],
  [/b[ií]ceps/i, "biceps"],
  [/tr[ií]ceps/i, "triceps"],
  [/ombro|trap[eé]zio|pesco[cç]o|cervical/i, "ombros"],
  [/antebra[cç]o/i, "antebraco"],
  [/agachamento|membros inferiores|quadr[ií]ceps|coxa/i, "quadriceps"],
  [/posterior/i, "posterior"],
  [/gl[uú]teo/i, "gluteos"],
  [/adutor/i, "adutores"],
  [/panturrilha/i, "panturrilha"],
  [/abd[oô]m|core/i, "abdomen"],
  [/cardio/i, "cardio"],
];

/** Grupo padrão a partir do nome da pasta ("02 - Peito" → peito). */
export function folderGroup(folder: string): MuscleGroup | null {
  return GROUP_WORDS.find(([re]) => re.test(folder))?.[1] ?? null;
}

export type CatalogRef = { id: string; name: string; muscle_group: MuscleGroup };
export type PlanFile = { file: string; size: number };
export type PlanRow = PlanFile & {
  /** Exercício que já existe (atualiza a execução) ou null (cria um novo com `name`). */
  equipmentId: string | null;
  name: string;
  group: MuscleGroup;
  /** Outro arquivo do mesmo exercício já foi escolhido (fica de fora, mas dá para trocar). */
  duplicate: boolean;
};

/** Correspondência direta pelo nome (sem acento, maiúsculas ou hífens). */
export function exactMatch(file: string, catalog: CatalogRef[]): CatalogRef | null {
  const key = mediaKey(fileBaseName(file));
  return catalog.find((c) => mediaKey(c.name) === key) ?? null;
}

export const IMPORT_SYSTEM = `Você organiza o catálogo de exercícios de musculação de um app brasileiro.
Recebe nomes de arquivos de GIFs de execução (em português ou inglês) e o catálogo atual.
Para cada arquivo: se for o MESMO exercício de um item do catálogo (mesmo movimento e equipamento), devolva o id dele;
senão, dê o nome em português do Brasil como se fala na academia (curto, ex.: "Supino inclinado com halteres") e o grupo muscular principal.
Grupos válidos: ${MUSCLE_GROUPS.map((g) => g.value).join(", ")}.
Responda só JSON: {"itens":[{"i":0,"id":"<id do catálogo ou null>","nome":"...","grupo":"..."}]} com um item por arquivo, na mesma ordem.`;

export function importPrompt(files: string[], catalog: CatalogRef[], folderHint: string): string {
  return JSON.stringify({
    pasta: folderHint,
    arquivos: files.map((f, i) => ({ i, arquivo: fileBaseName(f) })),
    catalogo: catalog.map((c) => ({ id: c.id, nome: c.name, grupo: c.muscle_group })),
  });
}

const isGroup = (g: unknown): g is MuscleGroup => MUSCLE_GROUPS.some((m) => m.value === g);

/**
 * Junta a resposta da IA (pode faltar ou vir torta) com o que dá para saber sem ela:
 * nome exato do catálogo > id válido da IA > nome novo (IA ou do arquivo), grupo da IA > da pasta.
 */
export function buildPlan(files: PlanFile[], catalog: CatalogRef[], fallbackGroup: MuscleGroup, ai: unknown): PlanRow[] {
  const items = Array.isArray((ai as { itens?: unknown })?.itens) ? ((ai as { itens: unknown[] }).itens as Record<string, unknown>[]) : [];
  const byId = new Map(catalog.map((c) => [c.id, c]));
  const rows = files.map((f, i): PlanRow => {
    const exact = exactMatch(f.file, catalog);
    const it = items.find((x) => x?.i === i) ?? {};
    const hit = exact ?? (typeof it.id === "string" ? byId.get(it.id) ?? null : null);
    if (hit) return { ...f, equipmentId: hit.id, name: hit.name, group: hit.muscle_group, duplicate: false };
    const aiName = typeof it.nome === "string" ? it.nome.trim() : "";
    const name = prettyName(aiName.length >= 2 ? aiName : fileBaseName(f.file));
    // Nome novo que coincide com um do catálogo (ex.: tradução igual) também atualiza o existente.
    const same = catalog.find((c) => mediaKey(c.name) === mediaKey(name));
    if (same) return { ...f, equipmentId: same.id, name: same.name, group: same.muscle_group, duplicate: false };
    return { ...f, equipmentId: null, name, group: isGroup(it.grupo) ? it.grupo : fallbackGroup, duplicate: false };
  });
  return markDuplicates(rows);
}

/** Um GIF por exercício: fica o menor arquivo (carrega mais rápido no celular); os outros viram duplicados. */
export function markDuplicates<T extends PlanRow>(rows: T[]): T[] {
  const best = new Map<string, number>();
  rows.forEach((r, i) => {
    const key = r.equipmentId ?? `novo:${mediaKey(r.name)}`;
    const cur = best.get(key);
    if (cur === undefined || r.size < rows[cur].size) best.set(key, i);
  });
  return rows.map((r, i) => ({ ...r, duplicate: best.get(r.equipmentId ?? `novo:${mediaKey(r.name)}`) !== i }));
}
