// Shared drawing helpers — классический «учебниковый» стиль.
export const C = {
  bg: "#fafaf2",
  ink: "#1a1a1a",
  inkSoft: "#3a3a3a",
  grid: "#dde1cf",
  gridStrong: "#c8ccba",
  axis: "#6b7261",

  red: "#d23a3a",
  blue: "#2c6fb0",
  green: "#3d8a3d",
  yellow: "#e7c12b",
  orange: "#dd7b1a",
  brown: "#8a5a2a",
  purple: "#7a3bb5",
  steel: "#7a8294",
  wood: "#a67648",
  woodDark: "#6b4a2a",
  water: "#3da0d6",
  waterDark: "#2078b3",
  rope: "#4a4a4a",
};

export function clear(ctx: CanvasRenderingContext2D, w: number, h: number, fill = C.bg) {
  ctx.fillStyle = fill;
  ctx.fillRect(0, 0, w, h);
}

export function grid(ctx: CanvasRenderingContext2D, w: number, h: number, step = 40) {
  ctx.strokeStyle = C.grid;
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let x = step; x < w; x += step) {
    ctx.moveTo(x + 0.5, 0); ctx.lineTo(x + 0.5, h);
  }
  for (let y = step; y < h; y += step) {
    ctx.moveTo(0, y + 0.5); ctx.lineTo(w, y + 0.5);
  }
  ctx.stroke();
}

export function arrow(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number, x2: number, y2: number,
  color = C.red, width = 2, head = 9,
) {
  const ang = Math.atan2(y2 - y1, x2 - x1);
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2 - head * 0.6 * Math.cos(ang), y2 - head * 0.6 * Math.sin(ang));
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x2, y2);
  ctx.lineTo(x2 - head * Math.cos(ang - 0.35), y2 - head * Math.sin(ang - 0.35));
  ctx.lineTo(x2 - head * Math.cos(ang + 0.35), y2 - head * Math.sin(ang + 0.35));
  ctx.closePath();
  ctx.fill();
}

export function ball(
  ctx: CanvasRenderingContext2D, x: number, y: number, r: number,
  fill = C.red, stroke = C.ink,
) {
  ctx.fillStyle = fill;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // subtle highlight (flat-shaded look)
  ctx.fillStyle = "rgba(255,255,255,0.35)";
  ctx.beginPath();
  ctx.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
  ctx.fill();
}

export function label(
  ctx: CanvasRenderingContext2D, text: string, x: number, y: number,
  opts: { color?: string; size?: number; align?: CanvasTextAlign; bold?: boolean } = {},
) {
  ctx.fillStyle = opts.color ?? C.ink;
  ctx.font = `${opts.bold ? "600 " : ""}${opts.size ?? 12}px ui-sans-serif, system-ui, sans-serif`;
  ctx.textAlign = opts.align ?? "left";
  ctx.textBaseline = "alphabetic";
  ctx.fillText(text, x, y);
}

export function hud(
  ctx: CanvasRenderingContext2D, x: number, y: number, lines: string[],
) {
  ctx.font = "12px ui-monospace, monospace";
  const padX = 10, padY = 8, lh = 16;
  const w = Math.max(...lines.map(l => ctx.measureText(l).width)) + padX * 2;
  const h = lines.length * lh + padY * 2 - 4;
  ctx.fillStyle = "rgba(255,255,255,0.92)";
  ctx.strokeStyle = C.gridStrong;
  ctx.lineWidth = 1;
  ctx.fillRect(x, y, w, h);
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.fillStyle = C.ink;
  lines.forEach((l, i) => ctx.fillText(l, x + padX, y + padY + lh * (i + 1) - 4));
}

export function ground(
  ctx: CanvasRenderingContext2D, x1: number, x2: number, y: number,
  fill = C.green, stroke = "#2c5e2c", hatch = true,
) {
  ctx.fillStyle = fill;
  ctx.fillRect(x1, y, x2 - x1, 18);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.moveTo(x1, y); ctx.lineTo(x2, y); ctx.stroke();
  if (hatch) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let xx = x1; xx < x2; xx += 10) {
      ctx.moveTo(xx, y); ctx.lineTo(xx - 8, y + 14);
    }
    ctx.stroke();
  }
}

// Стенка с штриховкой — обычно для опор, потолков, подвесов.
export function hatched(
  ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number,
  side: "top" | "bottom" | "left" | "right" = "top",
) {
  ctx.fillStyle = "#dcdfd0";
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.2;
  ctx.strokeRect(x + 0.5, y + 0.5, w, h);
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (side === "top") {
    for (let xx = x; xx < x + w; xx += 8) { ctx.moveTo(xx, y + h); ctx.lineTo(xx + 6, y + h + 8); }
  } else if (side === "bottom") {
    for (let xx = x; xx < x + w; xx += 8) { ctx.moveTo(xx, y); ctx.lineTo(xx + 6, y - 8); }
  } else if (side === "left") {
    for (let yy = y; yy < y + h; yy += 8) { ctx.moveTo(x + w, yy); ctx.lineTo(x + w + 8, yy + 6); }
  } else {
    for (let yy = y; yy < y + h; yy += 8) { ctx.moveTo(x, yy); ctx.lineTo(x - 8, yy + 6); }
  }
  ctx.stroke();
}

export function spring(
  ctx: CanvasRenderingContext2D,
  x1: number, y1: number, x2: number, y2: number,
  coils = 12, amp = 8,
) {
  const dx = x2 - x1, dy = y2 - y1;
  const L = Math.hypot(dx, dy);
  const nx = dx / L, ny = dy / L;
  const px = -ny, py = nx;
  ctx.strokeStyle = C.ink;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  const seg = coils * 2;
  for (let i = 1; i < seg; i++) {
    const t = i / seg;
    const cx = x1 + nx * L * t;
    const cy = y1 + ny * L * t;
    const off = (i % 2 === 0 ? 1 : -1) * amp;
    ctx.lineTo(cx + px * off, cy + py * off);
  }
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

// Маркер шарнира / точки подвеса.
export function pivot(ctx: CanvasRenderingContext2D, x: number, y: number, r = 4) {
  ctx.fillStyle = C.ink;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff";
  ctx.beginPath(); ctx.arc(x, y, r * 0.4, 0, Math.PI * 2); ctx.fill();
}
