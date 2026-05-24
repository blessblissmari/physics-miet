import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, hatched, pivot, ball, label, hud, arrow } from "../lib/draw";

export default function Pendulum() {
  const [L, setL] = useState(1.5);
  const [g, setG] = useState(9.81);
  const [damp, setDamp] = useState(0.08);
  const [theta0, setTheta0] = useState(45);
  const [showPhase, setShowPhase] = useState(true);
  const [running, setRunning] = useState(true);

  const params = useRef({ L, g, damp, running });
  params.current = { L, g, damp, running };

  const state = useRef({ theta: (theta0 * Math.PI) / 180, omega: 0, trail: [] as { x: number; y: number }[], phase: [] as { th: number; om: number }[] });

  const reset = () => {
    state.current = { theta: (theta0 * Math.PI) / 180, omega: 0, trail: [], phase: [] };
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    // pivot mount on ceiling
    const cx = w * 0.4, cy = 60;
    hatched(ctx, cx - 60, 20, 120, 14, "bottom");

    // physics
    if (p.running) {
      const sub = 6;
      for (let i = 0; i < sub; i++) {
        const ddt = dt / sub;
        const alpha = -(p.g / p.L) * Math.sin(state.current.theta) - p.damp * state.current.omega;
        state.current.omega += alpha * ddt;
        state.current.theta += state.current.omega * ddt;
      }
      state.current.phase.push({ th: state.current.theta, om: state.current.omega });
      if (state.current.phase.length > 500) state.current.phase.shift();
    }

    const scale = Math.min(w, h) * 0.18;
    const Lp = p.L * scale;
    const bx = cx + Math.sin(state.current.theta) * Lp;
    const by = cy + Math.cos(state.current.theta) * Lp;

    state.current.trail.push({ x: bx, y: by });
    if (state.current.trail.length > 80) state.current.trail.shift();

    // trail
    ctx.strokeStyle = "rgba(210,58,58,0.35)"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    state.current.trail.forEach((pt, i) => i === 0 ? ctx.moveTo(pt.x, pt.y) : ctx.lineTo(pt.x, pt.y));
    ctx.stroke();

    // rod
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();

    // dotted equilibrium
    ctx.strokeStyle = C.inkSoft;
    ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx, cy + Lp + 30); ctx.stroke();
    ctx.setLineDash([]);

    // angle arc
    ctx.strokeStyle = C.blue; ctx.lineWidth = 1.5;
    ctx.beginPath();
    const s = Math.sign(state.current.theta) || 1;
    ctx.arc(cx, cy, 24, Math.PI / 2, Math.PI / 2 + state.current.theta, s < 0);
    ctx.stroke();
    label(ctx, `θ = ${(state.current.theta * 180 / Math.PI).toFixed(1)}°`, cx + 30, cy + 14, { size: 11, color: C.blue });

    pivot(ctx, cx, cy, 5);
    ball(ctx, bx, by, 16, C.red);

    // gravity arrow
    arrow(ctx, bx, by, bx, by + 36, C.inkSoft, 1.5);
    label(ctx, "mg", bx + 6, by + 32, { size: 10, color: C.inkSoft });

    // phase portrait
    if (showPhase) {
      const pw = 200, ph = 140;
      const px = w - pw - 16, py = h - ph - 16;
      ctx.fillStyle = "#fff"; ctx.fillRect(px, py, pw, ph);
      ctx.strokeStyle = C.gridStrong; ctx.strokeRect(px + 0.5, py + 0.5, pw, ph);
      // axes
      ctx.strokeStyle = C.axis;
      ctx.beginPath();
      ctx.moveTo(px, py + ph / 2); ctx.lineTo(px + pw, py + ph / 2);
      ctx.moveTo(px + pw / 2, py); ctx.lineTo(px + pw / 2, py + ph);
      ctx.stroke();
      label(ctx, "θ", px + pw - 8, py + ph / 2 - 4, { size: 10, color: C.axis, align: "right" });
      label(ctx, "ω", px + pw / 2 + 6, py + 12, { size: 10, color: C.axis });
      label(ctx, "Фазовый портрет", px + 6, py + 12, { size: 11, color: C.ink, bold: true });

      ctx.strokeStyle = C.blue; ctx.lineWidth = 1.2;
      ctx.beginPath();
      state.current.phase.forEach((pt, i) => {
        const xx = px + pw / 2 + (pt.th / Math.PI) * pw * 0.45;
        const yy = py + ph / 2 - pt.om * 10;
        if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      });
      ctx.stroke();
      // current point
      const cur = state.current.phase[state.current.phase.length - 1];
      if (cur) {
        const xx = px + pw / 2 + (cur.th / Math.PI) * pw * 0.45;
        const yy = py + ph / 2 - cur.om * 10;
        ball(ctx, xx, yy, 3, C.red);
      }
    }

    // HUD
    const T = 2 * Math.PI * Math.sqrt(p.L / p.g);
    const E = 0.5 * (p.L * state.current.omega) ** 2 + p.g * p.L * (1 - Math.cos(state.current.theta));
    hud(ctx, 14, 14, [
      `L = ${p.L.toFixed(2)} м`,
      `g = ${p.g.toFixed(2)} м/с²`,
      `T₀ = ${T.toFixed(2)} с`,
      `E = ${E.toFixed(2)} Дж/кг`,
    ]);
  });

  return (
    <SimShell
      title="Простой маятник"
      subtitle="Нелинейная динамика + фазовый портрет"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
            <button className="btn" onClick={reset}>Сброс</button>
          </div>
          <Slider label="Длина L" value={L} min={0.2} max={3} step={0.05} unit=" м" onChange={setL} />
          <Slider label="Гравитация g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG} />
          <Slider label="Затухание" value={damp} min={0} max={1} step={0.01} onChange={setDamp} />
          <Slider label="Начальный угол θ₀" value={theta0} min={0} max={170} step={1} unit="°" onChange={(v) => { setTheta0(v); state.current.theta = (v * Math.PI) / 180; state.current.omega = 0; state.current.phase = []; state.current.trail = []; }} />
          <Toggle label="Фазовый портрет" value={showPhase} onChange={setShowPhase} />
        </>
      }
      formulas={<>
        <div>θ̈ = −(g/L)·sin θ − γ·θ̇</div>
        <div>T₀ ≈ 2π·√(L/g)</div>
        <div>E = ½ω²L² + gL(1−cos θ)</div>
      </>}
      description="Полное нелинейное уравнение — на больших углах период растёт. Фазовый портрет показывает энергию: спираль = диссипация."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
