import { RETRO_THEMES, retroNumber, type RetroSlide } from "@/lib/retro";

const W = 1080;
const H = 1920;
const PAD = 80;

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

/** Raios atrás do emoji. */
function rays(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string) {
  ctx.save();
  const g = ctx.createRadialGradient(cx, cy, r * 0.2, cx, cy, r);
  g.addColorStop(0, color);
  g.addColorStop(1, "transparent");
  ctx.globalAlpha = 0.28;
  ctx.fillStyle = g;
  for (let k = 0; k < 12; k++) {
    const a = (k * Math.PI * 2) / 12;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, r, a, a + Math.PI / 15);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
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
  const max = W - PAD * 2;

  const g = ctx.createLinearGradient(0, 0, W * 0.4, H);
  g.addColorStop(0, t.from);
  g.addColorStop(1, t.to);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Formas de fundo
  ctx.globalAlpha = 0.22;
  ctx.fillStyle = t.blob;
  ctx.beginPath();
  ctx.arc(W - 60, 380, 300, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(40, H - 300, 240, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Número gigante vazado no fundo
  const mark = slide.value != null ? retroNumber(slide.value) : String(year);
  ctx.save();
  ctx.translate(-30, H * 0.8);
  ctx.rotate(-0.17);
  ctx.globalAlpha = 0.13;
  ctx.strokeStyle = t.text;
  ctx.lineWidth = 6;
  ctx.font = `800 560px ${display}`;
  ctx.strokeText(mark, 0, 0);
  ctx.restore();

  // Faixa da bandeira
  ctx.fillStyle = "#009c3b";
  ctx.fillRect(0, 0, W, 16);
  ctx.fillStyle = "#ffc72c";
  ctx.fillRect(0, 16, W, 10);
  ctx.fillStyle = "#1a3f99";
  ctx.fillRect(0, 26, W, 8);

  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = t.text;
  ctx.font = `800 52px ${display}`;
  ctx.fillText("BoraTreinar", PAD, 140);
  ctx.fillStyle = t.soft;
  ctx.font = `600 36px ${body}`;
  ctx.fillText(`Retrospectiva ${year}`, PAD, 192);

  let y = 320;
  ctx.fillStyle = t.soft;
  ctx.font = `700 60px ${body}`;
  for (const l of wrap(ctx, slide.lead, max).slice(0, 3)) {
    ctx.fillText(l, PAD, y);
    y += 72;
  }

  if (slide.value != null) {
    const num = retroNumber(slide.value);
    const size = fitFont(ctx, num, display, 800, num.length <= 3 ? 360 : 300, 140, max);
    y += size * 0.78;
    ctx.fillStyle = t.accent;
    ctx.fillText(num, PAD - 8, y);
    if (slide.unit) {
      ctx.fillStyle = t.text;
      ctx.font = `800 88px ${display}`;
      for (const l of wrap(ctx, slide.unit, max).slice(0, 2)) {
        y += 94;
        ctx.fillText(l, PAD, y);
      }
    }
  } else if (slide.title) {
    let size = slide.title.length <= 5 ? 360 : slide.title.length <= 10 ? 210 : 150;
    ctx.font = `800 ${size}px ${display}`;
    let lines = wrap(ctx, slide.title, max);
    while ((lines.length > 3 || lines.some((l) => ctx.measureText(l).width > max)) && size > 80) {
      size -= 10;
      ctx.font = `800 ${size}px ${display}`;
      lines = wrap(ctx, slide.title, max);
    }
    ctx.fillStyle = t.accent;
    y += 20;
    for (const l of lines) {
      y += size * 0.95;
      ctx.fillText(l, PAD - 4, y);
    }
  }

  y += 90;
  ctx.fillStyle = t.text;
  ctx.font = `600 50px ${body}`;
  for (const l of wrap(ctx, slide.quip, max).slice(0, 4)) {
    ctx.fillText(l, PAD, y);
    y += 64;
  }

  // Faixa com o texto do story
  y += 10;
  const ribbon = `${slide.ribbon ?? `BORA TREINAR ${year}`} ★ `.repeat(6);
  ctx.save();
  ctx.translate(W / 2, y + 40);
  ctx.rotate(-0.087);
  ctx.fillStyle = t.accent;
  ctx.fillRect(-W, -42, W * 2, 84);
  ctx.fillStyle = t.from;
  ctx.font = `800 48px ${display}`;
  ctx.textBaseline = "middle";
  ctx.fillText(ribbon, -W / 2 - 40, 4);
  ctx.restore();
  ctx.textBaseline = "alphabetic";
  y += 130;

  // Ilustração no espaço que sobra
  const top = y;
  const bottom = H - 210;
  const area = bottom - top;
  const v = slide.visual;
  if (v && area > 180) {
    const cx = W / 2;
    const cy = top + area / 2;
    if (v.kind === "emoji") {
      rays(ctx, cx, cy, Math.min(area * 0.75, 520), t.accent);
      const size = Math.min(380, area * 0.9);
      ctx.font = `${size}px ${body}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(v.emoji, cx, cy);
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    } else if (v.kind === "equals") {
      rays(ctx, cx, cy, Math.min(area * 0.75, 520), t.accent);
      ctx.textBaseline = "middle";
      ctx.textAlign = "center";
      ctx.font = `230px ${body}`;
      ctx.fillText(v.left, PAD + 140, cy - 40);
      ctx.fillStyle = t.accent;
      ctx.font = `800 180px ${display}`;
      ctx.fillText("=", cx - 20, cy - 40);
      const each = v.count === 1 ? 240 : v.count <= 4 ? 150 : 110;
      const perRow = v.count <= 2 ? v.count : Math.ceil(v.count / 2);
      ctx.font = `${each}px ${body}`;
      for (let k = 0; k < v.count; k++) {
        const col = k % perRow;
        const row = Math.floor(k / perRow);
        const rows = Math.ceil(v.count / perRow);
        ctx.fillText(v.right, W - PAD - 150 - (perRow - 1 - col) * each * 0.9 + (perRow - 1) * each * 0.45, cy - 40 + (row - (rows - 1) / 2) * each);
      }
      ctx.fillStyle = t.text;
      ctx.font = `800 80px ${display}`;
      ctx.fillText(`= ${v.caption}`, cx, Math.min(bottom - 40, cy + 220));
      ctx.textAlign = "left";
      ctx.textBaseline = "alphabetic";
    } else if (v.kind === "evolution") {
      const bw = 300;
      const hMax = area - 150;
      const base = bottom - 70;
      const cols = [
        { x: PAD, kg: v.from, label: v.fromLabel, h: Math.max(0.12, v.from / v.to) * hMax, hi: false },
        { x: W - PAD - bw, kg: v.to, label: v.toLabel, h: hMax, hi: true },
      ];
      for (const col of cols) {
        ctx.globalAlpha = col.hi ? 1 : 0.3;
        ctx.fillStyle = col.hi ? t.accent : t.text;
        roundRect(ctx, col.x, base - col.h, bw, col.h, 36);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.fillStyle = col.hi ? t.accent : t.text;
        ctx.font = `800 76px ${display}`;
        ctx.textAlign = "center";
        ctx.fillText(`${retroNumber(col.kg)} kg`, col.x + bw / 2, base - col.h - 24);
        ctx.fillStyle = t.soft;
        ctx.font = `700 40px ${body}`;
        ctx.fillText(col.label.toUpperCase(), col.x + bw / 2, base + 56);
        ctx.textAlign = "left";
      }
      ctx.font = `150px ${body}`;
      ctx.textAlign = "center";
      ctx.fillText("🚀", cx, base - hMax * 0.35);
      ctx.textAlign = "left";
    } else if (v.kind === "track") {
      const ty = cy + 20;
      ctx.globalAlpha = 0.3;
      ctx.fillStyle = t.text;
      roundRect(ctx, PAD, ty, max, 26, 13);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = t.accent;
      roundRect(ctx, PAD, ty, max - 130, 26, 13);
      ctx.fill();
      ctx.font = `200px ${body}`;
      ctx.save();
      ctx.translate(PAD + max - 170, ty - 10);
      ctx.scale(-1, 1);
      ctx.fillText("🏃", -100, 0);
      ctx.restore();
      ctx.font = `120px ${body}`;
      ctx.fillText("🏁", W - PAD - 110, ty - 10);
      ctx.fillStyle = t.accent;
      ctx.font = `800 70px ${display}`;
      for (const [k, l] of wrap(ctx, v.label, max).slice(0, 2).entries()) ctx.fillText(l, PAD, ty + 140 + k * 80);
    } else if (v.kind === "stack") {
      const shown = Math.min(v.count, 21);
      const cols = shown <= 8 ? 4 : 7;
      const rows = Math.ceil(shown / cols);
      const cell = Math.min(max / cols, (area - 120) / Math.max(rows, 1), 220);
      ctx.font = `${Math.round(cell * 0.85)}px ${body}`;
      const start = bottom - (v.count > shown ? 110 : 0) - rows * cell;
      for (let i = 0; i < shown; i++) ctx.fillText(v.emoji, PAD + (i % cols) * cell, start + Math.floor(i / cols) * cell + cell * 0.85);
      if (v.count > shown) {
        ctx.fillStyle = t.accent;
        ctx.font = `800 100px ${display}`;
        ctx.fillText(`× ${retroNumber(v.count)}`, PAD, bottom - 10);
      }
    } else if (v.kind === "bars") {
      const n = v.values.length;
      const hi = Math.max(1, ...v.values);
      const gap = 14;
      const bw = (max - gap * (n - 1)) / n;
      const bh = area - 140;
      const base = bottom - 60;
      v.values.forEach((val, i) => {
        const h = Math.max(10, (val / hi) * bh);
        const x = PAD + i * (bw + gap);
        ctx.fillStyle = i === v.highlight ? t.accent : t.text;
        ctx.globalAlpha = i === v.highlight ? 1 : 0.25;
        roundRect(ctx, x, base - h, bw, h, Math.min(20, bw / 2));
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.textAlign = "center";
        if (i === v.highlight) {
          ctx.fillStyle = t.accent;
          ctx.font = `800 56px ${display}`;
          ctx.fillText(String(val), x + bw / 2, base - h - 20);
        }
        ctx.fillStyle = t.soft;
        ctx.font = `700 36px ${body}`;
        ctx.fillText(v.labels[i] ?? "", x + bw / 2, base + 50);
        ctx.textAlign = "left";
      });
    } else if (v.kind === "badges") {
      const items = v.items.slice(0, 9);
      const cols = items.length <= 4 ? 2 : 3;
      const rows = Math.ceil(items.length / cols);
      const gap = 24;
      const cw = (max - gap * (cols - 1)) / cols;
      const ch = Math.min(cw * 0.95, (area - gap * (rows - 1)) / rows);
      const start = top + (area - (rows * ch + gap * (rows - 1))) / 2;
      ctx.textAlign = "center";
      items.forEach((b, i) => {
        const x = PAD + (i % cols) * (cw + gap);
        const ry = start + Math.floor(i / cols) * (ch + gap);
        ctx.globalAlpha = 0.14;
        ctx.fillStyle = t.text;
        roundRect(ctx, x, ry, cw, ch, 40);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.font = `${Math.round(ch * 0.48)}px ${body}`;
        ctx.fillText(b.emoji, x + cw / 2, ry + ch * 0.58);
        ctx.fillStyle = t.soft;
        ctx.font = `700 ${Math.round(Math.min(36, ch * 0.13))}px ${body}`;
        let label = b.title;
        while (ctx.measureText(label).width > cw - 30 && label.length > 4) label = `${label.slice(0, -2).trimEnd()}…`;
        ctx.fillText(label, x + cw / 2, ry + ch - 26);
      });
      ctx.textAlign = "left";
    } else if (v.kind === "meter") {
      const passed = Math.round(v.value / 10);
      const step = max / 10;
      ctx.textAlign = "center";
      ctx.font = `${Math.round(step * 0.8)}px ${body}`;
      for (let k = 0; k < 10; k++) {
        ctx.globalAlpha = k < passed ? 0.4 : 1;
        ctx.fillText(k < passed ? "🐢" : "🏃", PAD + step * (k + 0.5), cy - 90);
      }
      ctx.globalAlpha = 0.25;
      ctx.fillStyle = t.text;
      roundRect(ctx, PAD, cy + 30, max, 40, 20);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.fillStyle = t.accent;
      roundRect(ctx, PAD, cy + 30, (max * v.value) / 100, 40, 20);
      ctx.fill();
      ctx.font = `150px ${body}`;
      ctx.fillText("🏆", PAD + (max * v.value) / 100, cy + 20);
      ctx.font = `800 120px ${display}`;
      ctx.fillText(v.label, cx, Math.min(bottom - 20, cy + 230));
      ctx.textAlign = "left";
    } else if (v.kind === "versus") {
      rays(ctx, cx, cy, Math.min(area * 0.75, 520), t.accent);
      const cw = max * 0.42;
      const ch = Math.min(area - 20, 560);
      const ry = cy - ch / 2;
      ctx.textAlign = "center";
      [v.left, v.right].forEach((c, k) => {
        const x = k ? W - PAD - cw : PAD;
        ctx.fillStyle = k ? t.accent : t.text;
        ctx.globalAlpha = k ? 1 : 0.15;
        roundRect(ctx, x, ry, cw, ch, 56);
        ctx.fill();
        ctx.globalAlpha = 1;
        ctx.font = `${Math.round(ch * 0.34)}px ${body}`;
        ctx.fillText(c.emoji, x + cw / 2, ry + ch * 0.42);
        ctx.fillStyle = k ? t.from : t.text;
        fitFont(ctx, c.value, display, 800, Math.round(ch * 0.2), 50, cw - 50);
        ctx.fillText(c.value, x + cw / 2, ry + ch * 0.7);
        ctx.font = `700 40px ${body}`;
        ctx.fillText(c.label.toUpperCase(), x + cw / 2, ry + ch - 50);
      });
      ctx.fillStyle = t.accent;
      ctx.font = `800 110px ${display}`;
      ctx.fillText("→", cx, cy + 36);
      ctx.textAlign = "left";
    } else if (v.kind === "quiz") {
      const rowH = Math.min(200, (area - 40) / 3);
      const start = top + (area - rowH * 3) / 2;
      v.options.forEach((o, k) => {
        const right = k === v.answer;
        const ry = start + k * rowH;
        ctx.fillStyle = right ? t.accent : t.text;
        ctx.globalAlpha = right ? 1 : 0.13;
        roundRect(ctx, PAD, ry, max, rowH - 30, 48);
        ctx.fill();
        ctx.globalAlpha = right ? 1 : 0.45;
        ctx.textBaseline = "middle";
        ctx.fillStyle = right ? t.from : t.text;
        ctx.font = `800 90px ${display}`;
        ctx.fillText(o, PAD + 50, ry + (rowH - 30) / 2 + 6);
        ctx.font = `80px ${body}`;
        ctx.textAlign = "right";
        ctx.fillText(right ? "✅" : "❌", W - PAD - 44, ry + (rowH - 30) / 2);
        ctx.textAlign = "left";
        ctx.textBaseline = "alphabetic";
        ctx.globalAlpha = 1;
      });
    } else if (v.kind === "list" || v.kind === "summary") {
      const items = v.items.slice(0, 4);
      const medals = ["🥇", "🥈", "🥉"];
      if (v.kind === "summary") {
        const tw = (max - 24) / 2;
        const th = Math.min(260, (area - 24) / 2);
        const start = bottom - th * 2 - 24;
        items.forEach((it, i) => {
          const x = PAD + (i % 2) * (tw + 24);
          const ry = start + Math.floor(i / 2) * (th + 24);
          ctx.globalAlpha = 0.16;
          ctx.fillStyle = t.text;
          roundRect(ctx, x, ry, tw, th, 40);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.fillStyle = t.accent;
          const vs = fitFont(ctx, it.value, display, 800, 110, 50, tw - 60);
          ctx.fillText(it.value, x + 36, ry + 40 + vs * 0.8);
          ctx.fillStyle = t.text;
          ctx.font = `600 40px ${body}`;
          ctx.fillText(it.label, x + 36, ry + th - 40);
        });
      } else {
        const rowH = Math.min(170, area / items.length);
        const start = bottom - rowH * items.length;
        items.forEach((it, i) => {
          const ry = start + i * rowH;
          ctx.globalAlpha = 0.16;
          ctx.fillStyle = t.text;
          roundRect(ctx, PAD, ry, max, rowH - 22, 36);
          ctx.fill();
          ctx.globalAlpha = 1;
          ctx.textBaseline = "middle";
          ctx.fillStyle = t.text;
          ctx.font = `700 48px ${body}`;
          let label = `${medals[i] ?? ""} ${it.label.replace(/^\d+\. /, "")}`.trim();
          while (ctx.measureText(label).width > max - 330 && label.length > 6) label = `${label.slice(0, -2).trimEnd()}…`;
          ctx.fillText(label, PAD + 36, ry + (rowH - 22) / 2);
          ctx.fillStyle = t.accent;
          ctx.font = `800 48px ${display}`;
          ctx.textAlign = "right";
          ctx.fillText(it.value, W - PAD - 36, ry + (rowH - 22) / 2);
          ctx.textAlign = "left";
          ctx.textBaseline = "alphabetic";
        });
      }
    }
  }

  ctx.fillStyle = t.text;
  ctx.font = `800 46px ${display}`;
  ctx.fillText("#RetrospectivaBoraTreinar", PAD, H - 110);
  ctx.fillStyle = t.soft;
  ctx.font = `600 34px ${body}`;
  ctx.fillText("Treine com o BoraTreinar 🇧🇷", PAD, H - 62);

  return new Promise((resolve) => c.toBlob(resolve, "image/png"));
}
