"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin-server";
import { AI_PROVIDERS, extractJson } from "@/lib/ai";
import { EQUIPMENT_BUCKET, isMuscleGroup, type MuscleGroup } from "@/lib/catalog";
import { MEDIA_BUCKET } from "@/lib/exercise-media";
import { IMPORT_SYSTEM, buildPlan, importPrompt, type CatalogRef, type PlanFile, type PlanRow } from "@/lib/media-import";

const isUuid = (s: unknown): s is string => typeof s === "string" && /^[0-9a-f-]{36}$/i.test(s);

/**
 * Passo 1: sugere o exercício de cada arquivo (nome exato do catálogo; senão a IA,
 * que entende os nomes em inglês). O admin revisa antes de importar.
 */
export async function planImport(files: PlanFile[], folderHint: string, group: MuscleGroup): Promise<{ rows: PlanRow[]; ai: boolean }> {
  const { db } = await requireAdmin();
  const list = files.slice(0, 120).map((f) => ({ file: String(f.file).slice(0, 200), size: Number(f.size) || 0 }));
  const fallback: MuscleGroup = isMuscleGroup(group) ? group : "corpo_inteiro";
  const { data } = await db.from("equipment").select("id, name, muscle_group").eq("is_default", true).order("name");
  const catalog = (data ?? []) as CatalogRef[];
  let ai: unknown = null;
  for (const p of AI_PROVIDERS.filter((x) => x.enabled())) {
    try {
      const text = await p.call(IMPORT_SYSTEM, importPrompt(list.map((f) => f.file), catalog, String(folderHint).slice(0, 80)), {
        maxTokens: 8000,
        timeoutMs: 45_000,
        json: true,
      });
      ai = extractJson(text);
      break;
    } catch (e) {
      console.error(`IA da importação (${p.source}) falhou:`, e instanceof Error ? e.message : e);
    }
  }
  return { rows: buildPlan(list, catalog, fallback, ai), ai: ai != null };
}

export type PreparedImport = {
  equipmentId: string;
  created: boolean;
  media: { path: string; token: string };
  /** Exercício sem foto: o primeiro quadro do GIF vira a foto (o navegador envia a imagem). */
  photo: { path: string; token: string } | null;
};

/** Passo 2 (por arquivo): garante o exercício (cria se for novo) e libera o envio direto ao Storage. */
export async function prepareImport(input: { equipmentId: string | null; name: string; group: MuscleGroup; kind: "gif" | "video" }): Promise<PreparedImport | { error: string }> {
  const { db } = await requireAdmin();
  let equipmentId = input.equipmentId;
  let created = false;
  if (equipmentId && !isUuid(equipmentId)) return { error: "Exercício inválido." };
  if (!equipmentId) {
    const name = String(input.name ?? "").trim().slice(0, 80);
    if (name.length < 2) return { error: "Nome do exercício muito curto." };
    if (!isMuscleGroup(input.group)) return { error: "Grupo muscular inválido." };
    const { data: found } = await db.from("equipment").select("id").eq("is_default", true).ilike("name", name.replace(/[%_\\]/g, "\\$&")).maybeSingle();
    if (found) equipmentId = found.id;
    else {
      const { data: ins, error } = await db
        .from("equipment")
        .insert({ name, muscle_group: input.group, is_default: true, is_bodyweight: false, created_by: null })
        .select("id")
        .single();
      if (error || !ins) return { error: `Não deu para criar "${name}": ${error?.message ?? "erro"}` };
      equipmentId = ins.id;
      created = true;
    }
  }
  const { data: eq } = await db.from("equipment").select("image_path, image_url").eq("id", equipmentId!).maybeSingle();
  if (!eq) return { error: "Exercício não encontrado." };

  const mediaPath = `importado/${equipmentId}/${crypto.randomUUID()}.${input.kind === "video" ? "mp4" : "gif"}`;
  const { data: m, error: me } = await db.storage.from(MEDIA_BUCKET).createSignedUploadUrl(mediaPath);
  if (me || !m) return { error: "Não deu para liberar o envio do arquivo." };
  let photo: PreparedImport["photo"] = null;
  if (!eq.image_path && !eq.image_url) {
    const photoPath = `admin/${crypto.randomUUID()}.webp`;
    const { data: p } = await db.storage.from(EQUIPMENT_BUCKET).createSignedUploadUrl(photoPath);
    if (p) photo = { path: photoPath, token: p.token };
  }
  return { equipmentId: equipmentId!, created, media: { path: mediaPath, token: m.token }, photo };
}

/**
 * Passo 3 (por arquivo): publica a execução no lugar da anterior (que fica como rejeitada no histórico)
 * e, se o exercício não tinha foto, usa o primeiro quadro enviado.
 */
export async function finishImport(input: { equipmentId: string; mediaPath: string; kind: "gif" | "video"; fileName: string; photoPath: string | null }): Promise<{ error?: string }> {
  const { db, profile } = await requireAdmin();
  if (!isUuid(input.equipmentId)) return { error: "Exercício inválido." };
  const prefix = `importado/${input.equipmentId}/`;
  if (!String(input.mediaPath).startsWith(prefix)) return { error: "Arquivo inválido." };
  const now = new Date().toISOString();
  await db
    .from("exercise_media")
    .update({ status: "rejeitado", reviewed_by: profile.id, reviewed_at: now })
    .eq("equipment_id", input.equipmentId)
    .eq("status", "aprovado");
  const { error } = await db.from("exercise_media").insert({
    equipment_id: input.equipmentId,
    kind: input.kind === "video" ? "video" : "gif",
    source: "importado",
    status: "aprovado",
    path: input.mediaPath,
    credit: `Importado pelo admin (${String(input.fileName).slice(0, 200)})`,
    created_by: profile.id,
    reviewed_by: profile.id,
    reviewed_at: now,
  });
  if (error) return { error: `Não deu para publicar: ${error.message}` };
  if (input.photoPath && /^admin\/[0-9a-f-]{36}\.webp$/.test(input.photoPath)) {
    await db
      .from("equipment")
      .update({ image_path: input.photoPath, image_credit: "Quadro da execução importada", image_updated_by: profile.id, image_updated_at: now })
      .eq("id", input.equipmentId)
      .is("image_path", null)
      .is("image_url", null);
  }
  return {};
}

/** Fim do lote: atualiza as telas que mostram exercícios e execuções. */
export async function importDone() {
  await requireAdmin();
  revalidatePath("/admin/execucoes");
  revalidatePath("/admin/exercicios");
  revalidatePath("/", "layout");
}
