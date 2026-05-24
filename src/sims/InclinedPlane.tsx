import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, ground, arrow, label, hud } from "../lib/draw";

export default function InclinedPlane() {
  const [angle, setAngle] = useState(25);
  const [mu, setMu] = useState(0.2);
  const [m, setM] = useState(2);
  const [g, setG] = useState(9.81);
  const [showVectors, setShowVectors] = useState(true);
  const [running, setRunning] = useState(true);

  const params = useRef({ angle, mu, m, g, running });
  params.current = { angle, mu, m, g, running };

  const state = useRef({ s: 0, v: 0 });
  const reset = () => { state.current = { s: 0, v: 0 }; };

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    const a = (p.angle * Math.PI) / 180;
    const baseX = w * 0.12, baseY = h * 0.82;
    const L = Math.min(w * 0.7, (baseY - 80) / Math.max(Math.sin(a), 0.05));
    const topX = baseX + L * Math.cos(a);
    const topY = baseY - L * Math.sin(a);

    // ground
    ground(ctx, 0, w, baseY);

    // wedge
    ctx.fillStyle = "#e2e6d6"; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(baseX, baseY); ctx.lineTo(topX, topY); ctx.lineTo(topX, baseY); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // angle arc
    ctx.strokeStyle = C.blue; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(baseX, baseY, 30, -a, 0); ctx.stroke();
    label(ctx, `α = ${p.angle.toFixed(0)}°`, baseX + 36, baseY - 6, { size: 11, color: C.blue });

    // physics step
    const Fg_par = p.m * p.g * Math.sin(a);
    const N = p.m * p.g * Math.cos(a);
    const Ffr_max = p.mu * N;
    let accel = 0;
    const moving = Math.abs(state.current.v) > 1e-4;
    if (moving) {
      const dir = Math.sign(state.current.v);
      accel = (Fg_par - dir * Ffr_max) / p.m;
    } else {
      if (Fg_par > Ffr_max) accel = (Fg_par - Ffr_max) / p.m;
      else accel = 0;
    }
    if (p.running) {
      state.current.v += accel * dt;
      state.current.s += state.current.v * dt;
      if (state.current.s < 0) { state.current.s = 0; state.current.v = 0; }
      if (state.current.s > L - 50) { state.current.s = L - 50; state.current.v = 0; }
    }

    // box on the incline
    const sx = state.current.s;
    const bx = topX - sx * Math.cos(a);
    const by = topY + sx * Math.sin(a);
    const boxSize = 36;
    const nx = -Math.sin(a), ny = -Math.cos(a);
    const cx = bx + nx * boxSize / 2;
    const cy = by + ny * boxSize / 2;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-a);
    ctx.fillStyle = C.red; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.fillRect(-boxSize / 2, -boxSize / 2, boxSize, boxSize);
    ctx.strokeRect(-boxSize / 2 + 0.5, -boxSize / 2 + 0.5, boxSize, boxSize);
    label(ctx, "m", 0, 5, { size: 13, color: "#fff", bold: true, align: "center" });
    ctx.restore();

    if (showVectors) {
      const sc = 6;
      // gravity (down)
      arrow(ctx, cx, cy, cx, cy + p.m * p.g * sc, C.inkSoft, 1.5);
      label(ctx, "mg", cx + 6, cy + p.m * p.g * sc - 4, { size: 10, color: C.inkSoft });
      // normal (perpendicular to surface, outward)
      arrow(ctx, cx, cy, cx + nx * N * sc, cy + ny * N * sc, C.blue, 1.5);
      label(ctx, "N", cx + nx * N * sc - 14, cy + ny * N * sc, { size: 10, color: C.blue });
      // friction (along surface, opposing motion or gravity component)
      const fdir = moving ? -Math.sign(state.current.v) : (Fg_par > 0 ? 1 : -1);
      const fx = -fdir * Math.cos(a), fy = fdir * Math.sin(a);
      const fr = Math.min(Ffr_max, Math.abs(Fg_par));
      if (fr > 0.01) {
        arrow(ctx, cx, cy, cx + fx * fr * sc, cy + fy * fr * sc, C.orange, 1.5);
        label(ctx, "F_тр", cx + fx * fr * sc + 4, cy + fy * fr * sc + 4, { size: 10, color: C.orange });
      }
    }

    hud(ctx, 14, 14, [
      `α  = ${p.angle.toFixed(0)}°`,
      `μ  = ${p.mu.toFixed(2)}`,
      `a  = ${accel.toFixed(2)} м/с²`,
      `v  = ${state.current.v.toFixed(2)} м/с`,
      `μ_crit = tg α = ${Math.tan(a).toFixed(2)}`,
    ]);
  });

  return (
    <SimShell
      title="Наклонная плоскость"
      subtitle="Сила тяжести, нормальная реакция и трение"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
            <button className="btn" onClick={reset}>Сброс</button>
          </div>
          <Slider label="Угол α" value={angle} min={0} max={60} step={1} unit="°" onChange={setAngle} />
          <Slider label="Коэф. трения μ" value={mu} min={0} max={1.2} step={0.02} onChange={setMu} />
          <Slider label="Масса m" value={m} min={0.5} max={10} step={0.1} unit=" кг" onChange={setM} />
          <Slider label="Гравитация g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG} />
          <Toggle label="Показывать векторы" value={showVectors} onChange={setShowVectors} />
        </>
      }
      formulas={<>
        <div>N = mg·cos α</div>
        <div>F_тр ≤ μN</div>
        <div>a = g(sin α − μcos α)</div>
      </>}
      description="Покой держится пока tg α ≤ μ. Иначе — скольжение с ускорением g(sin α − μcos α)."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
