import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, label, hud } from "../lib/draw";

export default function Interference() {
  const [d, setD] = useState(140);
  const [lambda, setLambda] = useState(60);
  const [running, setRunning] = useState(true);
  const [showNodes, setShowNodes] = useState(true);

  const params = useRef({ d, lambda, running, showNodes });
  params.current = { d, lambda, running, showNodes };

  const time = useRef(0);

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    if (p.running) time.current += dt;
    const t = time.current;

    const s1 = { x: w / 2 - p.d / 2, y: h / 2 };
    const s2 = { x: w / 2 + p.d / 2, y: h / 2 };
    const k = (2 * Math.PI) / p.lambda;
    const omega = 6;

    const id = ctx.createImageData(w, h);
    const data = id.data;
    const step = 2;
    for (let y = 0; y < h; y += step) {
      for (let x = 0; x < w; x += step) {
        const r1 = Math.hypot(x - s1.x, y - s1.y);
        const r2 = Math.hypot(x - s2.x, y - s2.y);
        const A = (Math.cos(k * r1 - omega * t) / Math.max(1, Math.sqrt(r1) * 0.2))
                + (Math.cos(k * r2 - omega * t) / Math.max(1, Math.sqrt(r2) * 0.2));
        // map A in roughly [-2, 2] to color: schoolbook style — light cream to blue (positive) / orange-red (negative)
        const v = Math.max(-1, Math.min(1, A * 0.55));
        let r = 250, g = 250, b = 242;
        if (v > 0) { // blue crest
          r = 250 - v * 200; g = 250 - v * 110; b = 242 + v * 13;
        } else { // red trough
          const vv = -v;
          r = 250; g = 250 - vv * 180; b = 242 - vv * 200;
        }
        for (let dy = 0; dy < step && y + dy < h; dy++) {
          for (let dx = 0; dx < step && x + dx < w; dx++) {
            const i = ((y + dy) * w + (x + dx)) * 4;
            data[i] = r; data[i + 1] = g; data[i + 2] = b; data[i + 3] = 255;
          }
        }
      }
    }
    ctx.putImageData(id, 0, 0);

    // nodal lines: where r1 − r2 = (n+½)λ
    if (p.showNodes) {
      ctx.strokeStyle = "rgba(40,40,40,0.35)"; ctx.lineWidth = 1;
      for (let n = -8; n <= 8; n++) {
        const c = (n + 0.5) * p.lambda;
        if (Math.abs(c) > p.d) continue;
        // hyperbola with foci s1,s2: parametric in screen coords
        const a = c / 2;
        const cf = p.d / 2;
        const b2 = cf * cf - a * a;
        if (b2 <= 0) continue;
        const bp = Math.sqrt(b2);
        ctx.beginPath();
        let first = true;
        for (let yy = -h; yy <= h; yy += 4) {
          const xx = a * Math.sqrt(1 + (yy * yy) / (bp * bp));
          for (const sgn of [-1, 1]) {
            const px = w / 2 + sgn * xx;
            const py = h / 2 + yy;
            if (px < 0 || px > w || py < 0 || py > h) continue;
            if (first) { ctx.moveTo(px, py); first = false; } else ctx.lineTo(px, py);
          }
        }
        ctx.stroke();
      }
    }

    // sources
    for (const s of [s1, s2]) {
      ctx.fillStyle = "#fff"; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.arc(s.x, s.y, 7, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = C.ink;
      ctx.beginPath(); ctx.arc(s.x, s.y, 2, 0, Math.PI * 2); ctx.fill();
    }
    label(ctx, "S₁", s1.x - 14, s1.y - 12, { size: 11, color: C.ink, bold: true });
    label(ctx, "S₂", s2.x + 8, s2.y - 12, { size: 11, color: C.ink, bold: true });

    hud(ctx, 14, 14, [
      `d = ${p.d.toFixed(0)} px`,
      `λ = ${p.lambda.toFixed(0)} px`,
      `d/λ = ${(p.d / p.lambda).toFixed(2)}`,
      `узлы: r₁−r₂ = (n+½)λ`,
    ]);
  });

  return (
    <SimShell
      title="Интерференция волн"
      subtitle="Поле двух точечных источников"
      controls={
        <>
          <button className="btn btn-primary w-full" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
          <Slider label="Расстояние d" value={d} min={20} max={400} step={2} unit=" px" onChange={setD} />
          <Slider label="Длина волны λ" value={lambda} min={20} max={140} step={2} unit=" px" onChange={setLambda} />
          <Toggle label="Узловые линии" value={showNodes} onChange={setShowNodes} />
        </>
      }
      formulas={<>
        <div>усиление: r₁ − r₂ = nλ</div>
        <div>гашение: r₁ − r₂ = (n + ½)λ</div>
      </>}
      description="Две сферические волны от S₁ и S₂. Синие гребни и красные впадины складываются; пунктирные линии — узлы (полное гашение)."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
