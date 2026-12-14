"use client";

import { useMemo, useRef, useState } from "react";
import { CheckCircle2, FolderUp, Loader2, Upload, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { inputClass } from "@/components/ui/field";
import { createClient } from "@/lib/supabase/client";
import { EQUIPMENT_BUCKET, MUSCLE_GROUPS, groupLabel, type MuscleGroup } from "@/lib/catalog";
import { MEDIA_BUCKET } from "@/lib/exercise-media";
import { fileBaseName, folderGroup, markDuplicates, type PlanRow } from "@/lib/media-import";
import { cn } from "@/lib/cn";
import { finishImport, importDone, planImport, prepareImport } from "./actions";

type Row = PlanRow & {
  key: string;
  folder: string;
  blob: File;
  include: boolean;
  status: "pendente" | "enviando" | "ok" | "erro";
  message?: string;
};

const CHUNK = 40;
const PARALLEL = 3;
const isMedia = (f: File) => /^(image\/gif|video\/mp4)$/.test(f.type) || /\.(gif|mp4)$/i.test(f.name);
const kindOf = (f: File): "gif" | "video" => (/mp4$/i.test(f.type) || /\.mp4$/i.test(f.name) ? "video" : "gif");
const folderOf = (f: File) => {
  const parts = (f as File & { webkitRelativePath?: string }).webkitRelativePath?.split("/") ?? [];
  return parts.length > 1 ? parts[parts.length - 2] : "";
};

/** Primeiro quadro do GIF como foto do exercício (WebP até 768 px). */
async function firstFrame(file: File): Promise<Blob | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 768 / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.round(img.naturalWidth * scale));
    c.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = c.getContext("2d");
    if (!ctx) return null;
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/webp", 0.85));
    return blob?.type === "image/webp" ? blob : null;
  } catch {
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function ImportTool() {
  const [folder, setFolder] = useState("");
  const [group, setGroup] = useState<MuscleGroup>("peito");
  const [rows, setRows] = useState<Row[]>([]);
  const [phase, setPhase] = useState<"escolher" | "analisando" | "revisar" | "importando" | "pronto">("escolher");
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [note, setNote] = useState<string | null>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const dirInput = useRef<HTMLInputElement>(null);

  async function analyze(list: File[]) {
    const files = list.filter(isMedia);
    if (!files.length) return setNote("Nenhum GIF ou MP4 encontrado.");
    setNote(null);
    setPhase("analisando");
    setProgress({ done: 0, total: files.length });
    // Cada subpasta ("02 - Peito") vira uma dica de grupo para a IA; sem pasta, vale o que foi escolhido acima.
    const byFolder = new Map<string, File[]>();
    for (const f of files) {
      const k = folderOf(f) || folder;
      byFolder.set(k, [...(byFolder.get(k) ?? []), f]);
    }
    const out: Row[] = [];
    let usedAi = true;
    for (const [dir, fs] of byFolder) {
      const g = folderGroup(dir) ?? group;
      for (let i = 0; i < fs.length; i += CHUNK) {
        const part = fs.slice(i, i + CHUNK);
        try {
          const r = await planImport(part.map((f) => ({ file: f.name, size: f.size })), dir || groupLabel(g), g);
          usedAi &&= r.ai;
          r.rows.forEach((row, j) => out.push({ ...row, key: `${dir}/${part[j].name}/${i + j}`, folder: dir, blob: part[j], include: true, status: "pendente" }));
        } catch {
          part.forEach((f, j) =>
            out.push({ file: f.name, size: f.size, equipmentId: null, name: fileBaseName(f.name), group: g, duplicate: false, key: `${dir}/${f.name}/${i + j}`, folder: dir, blob: f, include: true, status: "pendente" }),
          );
        }
        setProgress({ done: out.length, total: files.length });
      }
    }
    const marked = markDuplicates(out).map((r) => ({ ...r, include: !r.duplicate }));
    setRows(marked);
    setNote(usedAi ? null : "A IA não respondeu para parte dos arquivos: confira os nomes dos exercícios novos.");
    setPhase("revisar");
  }

  const update = (key: string, patch: Partial<Row>) => setRows((rs) => rs.map((r) => (r.key === key ? { ...r, ...patch } : r)));

  async function importOne(r: Row) {
    update(r.key, { status: "enviando", message: undefined });
    const supabase = createClient();
    const kind = kindOf(r.blob);
    const prep = await prepareImport({ equipmentId: r.equipmentId, name: r.name, group: r.group, kind });
    if ("error" in prep) return update(r.key, { status: "erro", message: prep.error });
    const up = await supabase.storage.from(MEDIA_BUCKET).uploadToSignedUrl(prep.media.path, prep.media.token, r.blob, {
      contentType: kind === "video" ? "video/mp4" : "image/gif",
    });
    if (up.error) return update(r.key, { status: "erro", message: `Envio do arquivo: ${up.error.message}` });
    let photoPath: string | null = null;
    if (prep.photo && kind === "gif") {
      const frame = await firstFrame(r.blob);
      if (frame) {
        const p = await supabase.storage.from(EQUIPMENT_BUCKET).uploadToSignedUrl(prep.photo.path, prep.photo.token, frame, { contentType: "image/webp" });
        if (!p.error) photoPath = prep.photo.path;
      }
    }
    const fin = await finishImport({ equipmentId: prep.equipmentId, mediaPath: prep.media.path, kind, fileName: r.file, photoPath });
    if (fin.error) return update(r.key, { status: "erro", message: fin.error });
    update(r.key, { status: "ok", equipmentId: prep.equipmentId, message: prep.created ? "Exercício novo criado" : "Execução atualizada" });
  }

  async function runImport() {
    const todo = rows.filter((r) => r.include && r.status !== "ok");
    if (!todo.length) return;
    setPhase("importando");
    setProgress({ done: 0, total: todo.length });
    // Arquivos do mesmo exercício vão em fila (não criam o exercício duas vezes); exercícios diferentes, em paralelo.
    const lanes = new Map<string, Row[]>();
    for (const r of todo) {
      const k = r.equipmentId ?? `novo:${r.name.toLowerCase()}`;
      lanes.set(k, [...(lanes.get(k) ?? []), r]);
    }
    const queue = [...lanes.values()];
    let done = 0;
    async function worker() {
      for (let lane = queue.shift(); lane; lane = queue.shift()) {
        for (const r of lane) {
          try {
            await importOne(r);
          } catch (e) {
            update(r.key, { status: "erro", message: e instanceof Error ? e.message : "Erro" });
          }
          setProgress({ done: ++done, total: todo.length });
        }
      }
    }
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    await importDone().catch(() => {});
    setPhase("pronto");
  }

  const counts = useMemo(() => {
    const inc = rows.filter((r) => r.include);
    return {
      total: rows.length,
      include: inc.length,
      novos: new Set(inc.filter((r) => !r.equipmentId).map((r) => r.name.toLowerCase())).size,
      atualiza: inc.filter((r) => r.equipmentId).length,
      ok: rows.filter((r) => r.status === "ok").length,
      erro: rows.filter((r) => r.status === "erro").length,
    };
  }, [rows]);

  const busy = phase === "analisando" || phase === "importando";

  return (
    <div className="space-y-4">
      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!busy) void analyze([...e.dataTransfer.files]);
        }}
        className="space-y-3 rounded-3xl border-2 border-dashed border-border bg-surface p-5"
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Pasta / grupo (dica para a IA)</span>
            <input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder="Ex.: 02 - Peito" className={inputClass} />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-semibold">Grupo dos exercícios novos</span>
            <select value={group} onChange={(e) => setGroup(e.target.value as MuscleGroup)} className={inputClass}>
              {MUSCLE_GROUPS.map((g) => (
                <option key={g.value} value={g.value}>
                  {g.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p className="text-sm text-muted">
          Arraste os arquivos para cá ou escolha abaixo. Escolhendo a <strong>pasta inteira</strong> (com as subpastas &quot;02 - Peito&quot;, &quot;03 - Bíceps&quot;…), cada subpasta usa o próprio grupo.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button type="button" disabled={busy} onClick={() => fileInput.current?.click()}>
            <Upload className="size-4" aria-hidden /> Escolher GIFs
          </Button>
          <Button type="button" variant="secondary" disabled={busy} onClick={() => dirInput.current?.click()}>
            <FolderUp className="size-4" aria-hidden /> Escolher pasta
          </Button>
        </div>
        <input ref={fileInput} type="file" multiple accept="image/gif,video/mp4" hidden onChange={(e) => e.target.files && void analyze([...e.target.files])} />
        <input
          ref={dirInput}
          type="file"
          multiple
          hidden
          {...({ webkitdirectory: "", directory: "" } as Record<string, string>)}
          onChange={(e) => e.target.files && void analyze([...e.target.files])}
        />
        {note && <p className="text-sm font-semibold text-pitanga-600">{note}</p>}
      </div>

      {busy && (
        <div className="flex items-center gap-3 rounded-2xl bg-ipe-100 p-3 text-sm dark:bg-ipe-500/15">
          <Loader2 className="size-5 animate-spin" aria-hidden />
          {phase === "analisando" ? "Analisando os nomes" : "Importando"}: {progress.done} de {progress.total}…
        </div>
      )}

      {rows.length > 0 && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-border/40 p-3 text-sm">
            <span>
              <strong>{counts.include}</strong> de {counts.total} arquivos · {counts.atualiza} atualizam exercícios existentes · {counts.novos} exercícios novos
              {counts.ok ? ` · ✅ ${counts.ok} importados` : ""}
              {counts.erro ? ` · ⚠️ ${counts.erro} com erro` : ""}
            </span>
            <Button type="button" disabled={busy || !counts.include || phase === "pronto"} onClick={() => void runImport()}>
              Importar {counts.include}
            </Button>
          </div>
          {phase === "pronto" && (
            <p className="rounded-2xl bg-bandeira-50 p-3 text-sm font-semibold dark:bg-bandeira-500/15">
              Pronto! {counts.ok} execuções publicadas{counts.erro ? `; ${counts.erro} com erro (dá para importar de novo só elas)` : ""}.
            </p>
          )}
          <ul className="space-y-2">
            {rows.map((r) => (
              <li key={r.key} className={cn("flex items-center gap-3 rounded-2xl border border-border p-2", !r.include && "opacity-50")}>
                <input
                  type="checkbox"
                  checked={r.include}
                  disabled={busy || r.status === "ok"}
                  onChange={(e) => update(r.key, { include: e.target.checked })}
                  aria-label={`Importar ${r.file}`}
                  className="size-5 accent-bandeira-500"
                />
                <Thumb file={r.blob} />
                <div className="min-w-0 flex-1 space-y-1">
                  <p className="truncate text-xs text-muted" title={r.file}>
                    {r.folder ? `${r.folder} / ` : ""}
                    {r.file} · {(r.size / 1_048_576).toFixed(1)} MB{r.duplicate ? " · mesmo exercício de outro arquivo" : ""}
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={r.name}
                      disabled={busy || r.status === "ok" || !!r.equipmentId}
                      onChange={(e) => update(r.key, { name: e.target.value })}
                      className={cn(inputClass, "min-w-0 flex-1 py-1.5 text-sm")}
                      aria-label="Exercício"
                    />
                    {r.equipmentId ? (
                      <button
                        type="button"
                        disabled={busy || r.status === "ok"}
                        onClick={() => update(r.key, { equipmentId: null })}
                        className="rounded-lg bg-bandeira-50 px-2 py-1 text-xs font-semibold dark:bg-bandeira-500/15"
                        title="Tocar para criar como exercício novo"
                      >
                        Atualiza existente
                      </button>
                    ) : (
                      <select
                        value={r.group}
                        disabled={busy || r.status === "ok"}
                        onChange={(e) => update(r.key, { group: e.target.value as MuscleGroup })}
                        className={cn(inputClass, "w-auto py-1.5 text-sm")}
                        aria-label="Grupo"
                      >
                        {MUSCLE_GROUPS.map((g) => (
                          <option key={g.value} value={g.value}>
                            Novo · {g.label}
                          </option>
                        ))}
                      </select>
                    )}
                  </div>
                  {r.message && <p className={cn("text-xs", r.status === "erro" ? "text-pitanga-600" : "text-muted")}>{r.message}</p>}
                </div>
                {r.status === "enviando" && <Loader2 className="size-5 animate-spin text-muted" aria-label="Enviando" />}
                {r.status === "ok" && <CheckCircle2 className="size-5 text-bandeira-600" aria-label="Importado" />}
                {r.status === "erro" && <XCircle className="size-5 text-pitanga-600" aria-label="Erro" />}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  );
}

/** Miniatura do arquivo (só carrega quando aparece na tela). */
function Thumb({ file }: { file: File }) {
  const url = useMemo(() => URL.createObjectURL(file), [file]);
  return /\.mp4$/i.test(file.name) ? (
    <video src={url} muted className="size-14 shrink-0 rounded-xl bg-white object-contain" />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={url} alt="" loading="lazy" className="size-14 shrink-0 rounded-xl bg-white object-contain" />
  );
}
