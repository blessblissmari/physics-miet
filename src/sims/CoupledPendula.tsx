import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, hatched, pivot, ball, spring, hud, label } from "../lib/draw";

export default function CoupledPendula() {
  const [L, setL] = useState(1.4);
  const [g, setG] = useState(9.81);
  const [kc, setKc] = useState(2.5);
  const [damp, setDamp] = useState(0.02);
  const [theta1_0, setTheta1_0] = useState(30);
  const [theta2_0, setTheta2_0] = useState(0);
  const [running, setRunning] = useState(true);

  const params = useRef({ L, g, kc, damp, running });
  params.current = { L, g, kc, damp, running };

  const state = useRef({
    t1: (theta1_0 * Math.PI) / 180, t2: (theta2_0 * Math.PI) / 180,
    w1: 0, w2: 0,
    hist1: [] as number[], hist2: [] as number[],
  });

  const reset = () => {
    state.current = {
      t1: (theta1_0 * Math.PI) / 180, t2: (theta2_0 * Math.PI) / 180,
      w1: 0, w2: 0, hist1: [], hist2: [],
    };
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    const cx1 = w * 0.32, cx2 = w * 0.55, cy = 60;
    hatched(ctx, cx1 - 30, 20, cx2 - cx1 + 60, 14, "bottom");

    if (p.running) {
      const sub = 8;
      for (let i = 0; i < sub; i++) {
        const ddt = dt / sub;
        const c = p.kc * (state.current.t2 - state.current.t1);
        const a1 = -(p.g / p.L) * Math.sin(state.current.t1) + c - p.damp * state.current.w1;
        const a2 = -(p.g / p.L) * Math.sin(state.current.t2) - c - p.damp * state.current.w2;
        state.current.w1 += a1 * ddt; state.current.t1 += state.current.w1 * ddt;
        state.current.w2 += a2 * ddt; state.current.t2 += state.current.w2 * ddt;
      }
      state.current.hist1.push(state.current.t1);
      state.current.hist2.push(state.current.t2);
      if (state.current.hist1.length > 500) { state.current.hist1.shift(); state.current.hist2.shift(); }
    }

    const scale = Math.min(w, h) * 0.18;
    const Lp = p.L * scale;
    const bx1 = cx1 + Math.sin(state.current.t1) * Lp;
    const by1 = cy + Math.cos(state.current.t1) * Lp;
    const bx2 = cx2 + Math.sin(state.current.t2) * Lp;
    const by2 = cy + Math.cos(state.current.t2) * Lp;

    // coupling spring at half-height
    const mid1x = cx1 + Math.sin(state.current.t1) * Lp * 0.6;
    const mid1y = cy + Math.cos(state.current.t1) * Lp * 0.6;
    const mid2x = cx2 + Math.sin(state.current.t2) * Lp * 0.6;
    const mid2y = cy + Math.cos(state.current.t2) * Lp * 0.6;
    spring(ctx, mid1x, mid1y, mid2x, mid2y, 10, 5);

    // rods
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx1, cy); ctx.lineTo(bx1, by1);
    ctx.moveTo(cx2, cy); ctx.lineTo(bx2, by2); ctx.stroke();

    pivot(ctx, cx1, cy, 4); pivot(ctx, cx2, cy, 4);
    ball(ctx, bx1, by1, 14, C.red);
    ball(ctx, bx2, by2, 14, C.blue);

    // chart θ₁ θ₂
    const pw = 280, ph = 120;
    const px = w - pw - 16, py = 16;
    ctx.fillStyle = "#fff"; ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = C.gridStrong; ctx.strokeRect(px + 0.5, py + 0.5, pw, ph);
    ctx.strokeStyle = C.axis; ctx.beginPath();
    ctx.moveTo(px, py + ph / 2); ctx.lineTo(px + pw, py + ph / 2); ctx.stroke();
    label(ctx, "θ₁, θ₂ (t)", px + 6, py + 14, { size: 11, bold: true });

    const drawLine = (arr: number[], color: string) => {
      ctx.strokeStyle = color; ctx.lineWidth = 1.4;
      ctx.beginPath();
      arr.forEach((v, i) => {
        const xx = px + (i / Math.max(1, arr.length - 1)) * pw;
        const yy = py + ph / 2 - (v / Math.PI) * ph * 0.45;
        if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      });
      ctx.stroke();
    };
    drawLine(state.current.hist1, C.red);
    drawLine(state.current.hist2, C.blue);

    hud(ctx, 14, 14, [
      `L = ${p.L.toFixed(2)} м`,
      `κ = ${p.kc.toFixed(2)}`,
      `θ₁ = ${(state.current.t1 * 180 / Math.PI).toFixed(1)}°`,
      `θ₂ = ${(state.current.t2 * 180 / Math.PI).toFixed(1)}°`,
    ]);
  });

  return (
    <SimShell
      title="Связанные маятники"
      subtitle="Биения и обмен энергией через пружину"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
            <button className="btn" onClick={reset}>Сброс</button>
          </div>
          <Slider label="Длина L" value={L} min={0.4} max={2.5} step={0.05} unit=" м" onChange={setL} />
          <Slider label="Гравитация g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG} />
          <Slider label="Связь κ" value={kc} min={0} max={10} step={0.1} onChange={setKc} />
          <Slider label="Затухание" value={damp} min={0} max={0.5} step={0.01} onChange={setDamp} />
          <Slider label="θ₁(0)" value={theta1_0} min={-60} max={60} step={1} unit="°" onChange={(v) => { setTheta1_0(v); state.current.t1 = (v * Math.PI) / 180; state.current.w1 = 0; state.current.hist1 = []; state.current.hist2 = []; }} />
          <Slider label="θ₂(0)" value={theta2_0} min={-60} max={60} step={1} unit="°" onChange={(v) => { setTheta2_0(v); state.current.t2 = (v * Math.PI) / 180; state.current.w2 = 0; }} />
        </>
      }
      formulas={<>
        <div>θ̈₁ = −(g/L)sinθ₁ + κ(θ₂−θ₁)</div>
        <div>θ̈₂ = −(g/L)sinθ₂ − κ(θ₂−θ₁)</div>
        <div>биения: ωᵦ = ω_+ − ω_−</div>
      </>}
      description="Запусти один маятник — энергия перетечёт во второй и обратно. Сильнее κ — быстрее биения."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
