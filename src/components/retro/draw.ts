import { RETRO_THEMES, retroNumber, type RetroSlide } from "@/lib/retro";

const W = 1080;
const H = 1920;
const PAD = 90;

function wrap(ctx: CanvasRenderingContext2D, text: string, max: number): string[] {
  const out: string[] = [];
  let line = "";
  for (const word of text.split(/\s+/)) {
    const next = line ? `${line} ${word}` : word;
    if (ctx.measureText(next).width > max && line) {
      out.push(line);
      line = word;
    } else line = next;
  }
  if (line) out.push(line);
  return out;
}

/** Fonte que cabe na largura (diminui até `min`). */
function fitFont(ctx: CanvasRenderingContext2D, text: string, family: string, weight: number, start: number, min: number, max: number) {
  let size = start;
  ctx.font = `${weight} ${size}px ${family}`;
  while (size > min && ctx.measureText(text).width > max) {
    size -= 4;
    ctx.font = `${weight} ${size}px ${family}`;
  }
  return size;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

/** Imagem 1080×1920 (stories do Instagram, status do WhatsApp) de um story, desenhada no aparelho. */
export async function drawRetroSlide(slide: RetroSlide, year: number): Promise<Blob | null> {
  await document.fonts?.ready;
  const display = getComputedStyle(document.querySelector(".font-display") ?? document.body).fontFamily;
  const body = getComputedStyle(document.body).fontFamily;
  const t = RETRO_THEMES[slide.theme];
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, t.from);
  g.addColorStop(1, t.to);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Formas de fundo
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = t.blob;
  ctx.beginPath();
  ctx.arc(W - 60, 360, 300, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(40, H - 300, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 0.18;
  ctx.strokeStyle = t.accent;
  ctx.lineWidth = 26;
  ctx.beginPath();
  ctx.arc(W - 120, H - 520, 170, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  // Faixa da bandeira
  ctx.fillStyle = "#009c3b";
  ctx.fillRect(0, 0, W, 16);
  ctx.fillStyle = "#ffc72c";
  ctx.fillRect(0, 16, W, 10);
  ctx.fillStyle = "#1a3f99";
  ctx.fillRect(0, 26, W, 8);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = t.text;
  ctx.font = `800 54px ${display}`;
  ctx.fillText("BoraTreinar", PAD, 150);
  ctx.fillStyle = t.soft;
  ctx.font = `600 38px ${body}`;
  ctx.fillText(`Retrospectiva ${year}`, PAD, 205);

  const max = W - PAD * 2;
  let y = 430;
  ctx.fillStyle = t.soft;
  ctx.font = `700 58px ${body}`;
  for (const l of wrap(ctx, slide.lead, max)) {
    ctx.fillText(l, PAD, y);
    y += 74;
  }
  y += 20;

  if (slide.value != null) {
    const num = retroNumber(slide.value);
    const size = fitFont(ctx, num, display, 800, 300, 120, max);
    y += size * 0.82;
    ctx.fillStyle = t.accent;
    ctx.fillText(num, PAD - 6, y);
    y += 20;
    if (slide.unit) {
      ctx.fillStyle = t.text;
      ctx.font = `800 78px ${display}`;
      y += 16;
      for (const l of wrap(ctx, slide.unit, max)) {
        y += 84;
        ctx.fillText(l, PAD, y);
      }
    }
  } else if (slide.title) {
    let size = slide.title.length <= 5 ? 300 : slide.title.length <= 10 ? 190 : 130;
    ctx.font = `800 ${size}px ${display}`;
    let lines = wrap(ctx, slide.title, max);
    while (lines.length === 1 && size > 130 && ctx.measureText(slide.title).width > max) {
      size -= 10;
      ctx.font = `800 ${size}px ${display}`;
    }
    while (lines.length > 3 && size > 70) {
      size -= 10;
      ctx.font = `800 ${size}px ${display}`;
      lines = wrap(ctx, slide.title, max);
    }
    ctx.fillStyle = t.accent;
    for (const l of lines) {
      y += size * 1.02;
      ctx.fillText(l, PAD - 4, y);
    }
  }

  y += 110;
  ctx.fillStyle = t.text;
  ctx.font = `500 50px ${body}`;
  for (const l of wrap(ctx, slide.quip, max).slice(0, 5)) {
    ctx.fillText(l, PAD, y);
    y += 66;
  }

  // Ilustração no espaço que sobra
  const top = y + 50;
  const bottom = H - 230;
  const v = slide.visual;
  if (v && bottom - top > 160) {
    const area = bottom - top;
    if (v.kind === "emoji") {
      const size = Math.min(320, area);
      ctx.font = `${size}px ${body}`;
      ctx.textAlign = "center";
      ctx.fillText(v.emoji, W / 2, top + area / 2 + size * 0.35);
      ctx.textAlign = "left";
    } else if (v.kind === "stack") {
      const shown = Math.min(v.count, 24);
      const cols = Math.min(shown, 8);
      const rows = Math.ceil(shown / cols);
      const cell = Math.min(max / cols, area / Math.max(rows, 1), 120);
      ctx.font = `${Math.round(cell * 0.8)}px ${body}`;
      for (let i = 0; i < shown; i++) {
        const cx = PAD + (i % cols) * cell;
        const cy = top + Math.floor(i / cols) * cell + cell * 0.8;
        ctx.fillText(v.emoji, cx, cy);
      }
      if (v.count > shown) {
        ctx.fillStyle = t.accent;
        ctx.font = `800 64px ${display}`;
        ctx.fillText(`× ${retroNumber(v.count)}`, PAD, top + rows * cell + 80);
      }
    } else if (v.kind === "bars") {
      const n = v.values.length;
      const hi = Math.max(1, ...v.values);
      const gap = 14;
      const bw = (max - gap * (n - 1)) / n;
      const bh = Math.min(area - 60, 420);
      const base = top + bh;
      v.values.forEach((val, i) => {
        const h = Math.max(8, (val / hi) * bh);
        ctx.fillStyle = i === v.highlight ? t.accent : t.text;
        ctx.globalAlpha = i === v.highlight ? 1 : 0.25;
        roundRect(ctx, PAD + i * (bw + gap), base - h, bw, h, Math.min(16, bw / 2));
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = t.soft;
        ctx.font = `700 34px ${body}`;
        ctx.textAlign = "center";
        ctx.fillText(v.labels[i] ?? "", PAD + i * (bw + gap) + bw / 2, base + 50);
        ctx.textAlign = "left";
      });
    } else if (v.kind === "list" || v.kind === "summary") {
      const items = v.items.slice(0, 4);
      const rowH = Math.min(140, area / items.length);
      items.forEach((it, i) => {
        const ry = top + i * rowH;
        ctx.globalAlpha = 0.16;
        ctx.fillStyle = t.text;
        roundRect(ctx, PAD, ry, max, rowH - 20, 28);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.textBaseline = "middle";
        if (v.kind === "summary") {
          ctx.fillStyle = t.accent;
          ctx.font = `800 64px ${display}`;
          ctx.fillText(it.value, PAD + 36, ry + (rowH - 20) / 2);
          const w = ctx.measureText(it.value).width;
          ctx.fillStyle = t.text;
          ctx.font = `600 40px ${body}`;
          ctx.fillText(it.label, PAD + 60 + w, ry + (rowH - 20) / 2);
        } else {
          ctx.fillStyle = t.text;
          ctx.font = `700 40px ${body}`;
          let label = it.label;
          while (ctx.measureText(label).width > max - 320 && label.length > 6) label = `${label.slice(0, -2).trimEnd()}…`;
          ctx.fillText(label, PAD + 36, ry + (rowH - 20) / 2);
          ctx.fillStyle = t.accent;
          ctx.font = `800 40px ${display}`;
          ctx.textAlign = "right";
          ctx.fillText(it.value, W - PAD - 36, ry + (rowH - 20) / 2);
          ctx.textAlign = "left";
        }
        ctx.textBaseline = "alphabetic";
      });
    }
  }

  ctx.fillStyle = t.text;
  ctx.font = `800 44px ${display}`;
  ctx.fillText("#RetrospectivaBoraTreinar", PAD, H - 120);
  ctx.fillStyle = t.soft;
  ctx.font = `600 34px ${body}`;
  ctx.fillText("Treine com o BoraTreinar 🇧🇷", PAD, H - 70);

  return new Promise((resolve) => c.toBlob(resolve, "image/png"));
}
