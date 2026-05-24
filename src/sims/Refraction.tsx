import { useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, label, hud, arrow } from "../lib/draw";
import { useRef } from "react";

export default function Refraction() {
  const [n1, setN1] = useState(1.0);
  const [n2, setN2] = useState(1.5);
  const [theta1, setTheta1] = useState(35);
  const [showWaves, setShowWaves] = useState(true);

  const params = useRef({ n1, n2, theta1, showWaves });
  params.current = { n1, n2, theta1, showWaves };

  const ref = useCanvas((ctx, w, h, _dt, t) => {
    const p = params.current;
    clear(ctx, w, h);

    const surfaceY = h / 2;
    // upper medium
    ctx.fillStyle = "#f4f8ff";
    ctx.fillRect(0, 0, w, surfaceY);
    // lower medium
    ctx.fillStyle = "#dfecf6";
    ctx.fillRect(0, surfaceY, w, h - surfaceY);

    // surface line
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(0, surfaceY); ctx.lineTo(w, surfaceY); ctx.stroke();

    const cx = w / 2;
    const a1 = (p.theta1 * Math.PI) / 180;
    // Snell: n1 sin a1 = n2 sin a2
    const sinA2 = (p.n1 * Math.sin(a1)) / p.n2;
    const tir = Math.abs(sinA2) > 1;
    const a2 = tir ? 0 : Math.asin(sinA2);

    const L = Math.min(w, h) * 0.42;

    // normal (vertical dashed)
    ctx.strokeStyle = C.inkSoft; ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath(); ctx.moveTo(cx, 30); ctx.lineTo(cx, h - 30); ctx.stroke();
    ctx.setLineDash([]);

    // incident ray (from upper-left to surface)
    const ix = cx - L * Math.sin(a1);
    const iy = surfaceY - L * Math.cos(a1);
    arrow(ctx, ix, iy, cx, surfaceY, C.red, 2, 10);
    label(ctx, "падающий", ix - 4, iy - 6, { size: 11, color: C.red, align: "right" });

    // reflected ray
    const rx = cx + L * Math.sin(a1);
    const ry = surfaceY - L * Math.cos(a1);
    arrow(ctx, cx, surfaceY, rx, ry, C.orange, 1.5, 9);
    label(ctx, "отражённый", rx + 6, ry, { size: 11, color: C.orange });

    // refracted (or fully reflected if TIR)
    if (!tir) {
      const tx = cx + L * Math.sin(a2);
      const ty = surfaceY + L * Math.cos(a2);
      arrow(ctx, cx, surfaceY, tx, ty, C.blue, 2, 10);
      label(ctx, "преломлённый", tx + 6, ty, { size: 11, color: C.blue });
    } else {
      label(ctx, "ПОЛНОЕ ВНУТРЕННЕЕ ОТРАЖЕНИЕ", cx + 60, surfaceY + 24, { size: 12, color: C.red, bold: true });
    }

    // angle arcs
    ctx.strokeStyle = C.red; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, surfaceY, 40, -Math.PI / 2 - a1, -Math.PI / 2); ctx.stroke();
    label(ctx, `α₁ = ${p.theta1.toFixed(1)}°`, cx - 60, surfaceY - 24, { size: 11, color: C.red, align: "right" });
    if (!tir) {
      ctx.strokeStyle = C.blue;
      ctx.beginPath(); ctx.arc(cx, surfaceY, 40, Math.PI / 2, Math.PI / 2 + a2); ctx.stroke();
      label(ctx, `α₂ = ${(a2 * 180 / Math.PI).toFixed(1)}°`, cx + 50, surfaceY + 36, { size: 11, color: C.blue });
    }

    // wavefronts (perpendicular to rays, moving)
    if (p.showWaves) {
      const drawWaves = (origin: { x: number; y: number }, dir: { x: number; y: number }, color: string, n: number) => {
        const lambda = 28 / n;
        const perp = { x: -dir.y, y: dir.x };
        ctx.strokeStyle = color; ctx.lineWidth = 1;
        for (let k = 0; k < 12; k++) {
          const phase = ((t * 0.4 * 60) % 1 + k) * lambda;
          const cx2 = origin.x + dir.x * phase;
          const cy2 = origin.y + dir.y * phase;
          ctx.beginPath();
          ctx.moveTo(cx2 - perp.x * 22, cy2 - perp.y * 22);
          ctx.lineTo(cx2 + perp.x * 22, cy2 + perp.y * 22);
          ctx.stroke();
        }
      };
      // incident: direction from (ix,iy) to (cx,surfaceY) — toward surface
      const di = { x: Math.sin(a1), y: Math.cos(a1) };
      drawWaves({ x: ix, y: iy }, di, "rgba(210,58,58,0.45)", p.n1);
      if (!tir) {
        const dr = { x: Math.sin(a2), y: Math.cos(a2) };
        drawWaves({ x: cx, y: surfaceY }, dr, "rgba(44,111,176,0.45)", p.n2);
      }
    }

    // labels for media
    label(ctx, `среда 1   n₁ = ${p.n1.toFixed(2)}`, 14, 24, { size: 12, bold: true });
    label(ctx, `среда 2   n₂ = ${p.n2.toFixed(2)}`, 14, surfaceY + 22, { size: 12, bold: true });

    const critical = p.n1 > p.n2 ? Math.asin(p.n2 / p.n1) * 180 / Math.PI : 90;
    hud(ctx, w - 220, 14, [
      `n₁·sin α₁ = ${(p.n1 * Math.sin(a1)).toFixed(3)}`,
      tir ? "α₁ > α_крит → ПВО" : `n₂·sin α₂ = ${(p.n2 * Math.sin(a2)).toFixed(3)}`,
      `α_крит = ${critical.toFixed(1)}°`,
      `v₁/v₂ = n₂/n₁ = ${(p.n2 / p.n1).toFixed(3)}`,
    ]);
  });

  return (
    <SimShell
      title="Преломление света"
      subtitle="Закон Снелла и полное внутреннее отражение"
      controls={
        <>
          <Slider label="n₁ (верхняя среда)" value={n1} min={1} max={2.5} step={0.01} onChange={setN1} />
          <Slider label="n₂ (нижняя среда)" value={n2} min={1} max={2.5} step={0.01} onChange={setN2} />
          <Slider label="Угол падения α₁" value={theta1} min={0} max={89} step={0.5} unit="°" onChange={setTheta1} />
          <Toggle label="Показывать волновые фронты" value={showWaves} onChange={setShowWaves} />
        </>
      }
      formulas={<>
        <div>n₁ sin α₁ = n₂ sin α₂</div>
        <div>α_крит = arcsin(n₂/n₁)</div>
        <div>v = c/n</div>
      </>}
      description="Установи n₁ &gt; n₂ (стекло→воздух) и крути угол — увидишь, как при α &gt; α_крит луч полностью отражается."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
