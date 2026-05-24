import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, hatched, spring, ball, hud, arrow, label } from "../lib/draw";

export default function SpringPendulum() {
  const [k, setK] = useState(15);
  const [m, setM] = useState(1);
  const [damp, setDamp] = useState(0.1);
  const [g, setG] = useState(9.81);
  const [y0, setY0] = useState(0.4);
  const [running, setRunning] = useState(true);

  const params = useRef({ k, m, damp, g, running });
  params.current = { k, m, damp, g, running };

  const state = useRef({ y: y0, vy: 0, trail: [] as number[] });

  const reset = () => { state.current = { y: y0, vy: 0, trail: [] }; };

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    const cx = w * 0.5;
    const ceilY = 60;
    hatched(ctx, cx - 60, 20, 120, 14, "bottom");

    if (p.running) {
      const sub = 8;
      for (let i = 0; i < sub; i++) {
        const ddt = dt / sub;
        // y = displacement from equilibrium; spring restoring = -k*y; damping = -c*v
        const a = -(p.k / p.m) * state.current.y - p.damp * state.current.vy;
        state.current.vy += a * ddt;
        state.current.y += state.current.vy * ddt;
      }
      state.current.trail.push(state.current.y);
      if (state.current.trail.length > 500) state.current.trail.shift();
    }

    const scale = 150;
    const restL = 140;
    const by = ceilY + restL + state.current.y * scale;

    spring(ctx, cx, ceilY, cx, by - 20, 14, 9);

    // equilibrium line
    ctx.strokeStyle = C.inkSoft; ctx.setLineDash([3, 4]); ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - 50, ceilY + restL); ctx.lineTo(cx + 50, ceilY + restL);
    ctx.stroke(); ctx.setLineDash([]);
    label(ctx, "равновесие", cx + 56, ceilY + restL + 4, { size: 10, color: C.inkSoft });

    // mass block
    ctx.fillStyle = C.red; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.fillRect(cx - 24, by - 20, 48, 32);
    ctx.strokeRect(cx - 24 + 0.5, by - 20 + 0.5, 48, 32);
    label(ctx, "m", cx, by - 2, { size: 13, color: "#fff", bold: true, align: "center" });

    // force arrows
    const Fs = -p.k * state.current.y;
    // Fg implicit via spring equilibrium offset
    arrow(ctx, cx + 40, by, cx + 40, by - Fs * 6, Fs > 0 ? C.blue : C.orange, 1.5, 8);
    label(ctx, `F_пр`, cx + 46, by - Fs * 3, { size: 10, color: Fs > 0 ? C.blue : C.orange });
    arrow(ctx, cx - 40, by, cx - 40, by + 22, C.inkSoft, 1.5, 8);
    label(ctx, "mg", cx - 56, by + 14, { size: 10, color: C.inkSoft });

    // y(t) plot
    const pw = 260, ph = 110;
    const px = w - pw - 16, py = 16;
    ctx.fillStyle = "#fff"; ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = C.gridStrong; ctx.strokeRect(px + 0.5, py + 0.5, pw, ph);
    ctx.strokeStyle = C.axis;
    ctx.beginPath();
    ctx.moveTo(px, py + ph / 2); ctx.lineTo(px + pw, py + ph / 2);
    ctx.stroke();
    label(ctx, "y(t)", px + 6, py + 14, { size: 11, color: C.ink, bold: true });

    ctx.strokeStyle = C.red; ctx.lineWidth = 1.4;
    ctx.beginPath();
    state.current.trail.forEach((yy, i) => {
      const xx = px + (i / Math.max(1, state.current.trail.length - 1)) * pw;
      const yyy = py + ph / 2 - yy * 40;
      if (i === 0) ctx.moveTo(xx, yyy); else ctx.lineTo(xx, yyy);
    });
    ctx.stroke();

    // HUD
    const T = 2 * Math.PI * Math.sqrt(p.m / p.k);
    hud(ctx, 14, 14, [
      `k = ${p.k.toFixed(1)} Н/м`,
      `m = ${p.m.toFixed(2)} кг`,
      `T = ${T.toFixed(2)} с`,
      `y = ${state.current.y.toFixed(3)} м`,
      `v = ${state.current.vy.toFixed(3)} м/с`,
    ]);

    // ball replacement (not used) – keep ball helper imported to avoid TS unused; use it as a tiny marker on equilibrium
    ball(ctx, cx, ceilY + restL, 2, C.ink, C.ink);
  });

  return (
    <SimShell
      title="Пружинный маятник"
      subtitle="Гармонические колебания груза на пружине"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
            <button className="btn" onClick={reset}>Сброс</button>
          </div>
          <Slider label="Жёсткость k" value={k} min={1} max={60} step={0.5} unit=" Н/м" onChange={setK} />
          <Slider label="Масса m" value={m} min={0.1} max={5} step={0.1} unit=" кг" onChange={setM} />
          <Slider label="Затухание c" value={damp} min={0} max={2} step={0.05} onChange={setDamp} />
          <Slider label="Гравитация g" value={g} min={0} max={25} step={0.1} unit=" м/с²" onChange={setG} />
          <Slider label="Начальное смещение y₀" value={y0} min={-0.6} max={0.6} step={0.02} unit=" м" onChange={(v) => { setY0(v); state.current.y = v; state.current.vy = 0; state.current.trail = []; }} />
        </>
      }
      formulas={<>
        <div>ÿ = −(k/m)·y − c·ẏ</div>
        <div>T = 2π·√(m/k)</div>
        <div>ω₀ = √(k/m)</div>
      </>}
      description="Гравитация смещает положение равновесия, но не меняет частоту. Затухание превращает синусоиду в спираль."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
