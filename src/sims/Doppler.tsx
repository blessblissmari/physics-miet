import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, label, hud, ball } from "../lib/draw";

type Wave = { x: number; y: number; t: number };

export default function Doppler() {
  const [c, setC] = useState(200);
  const [vs, setVs] = useState(120);
  const [f, setF] = useState(2);
  const [running, setRunning] = useState(true);

  const params = useRef({ c, vs, f, running });
  params.current = { c, vs, f, running };

  const state = useRef({ sx: 100, time: 0, waves: [] as Wave[], lastEmit: -10 });
  const reset = () => { state.current = { sx: 100, time: 0, waves: [], lastEmit: -10 }; };

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    if (p.running) {
      state.current.time += dt;
      state.current.sx += p.vs * dt;
      if (state.current.sx > w - 60) state.current.sx = 60;
      if (state.current.time - state.current.lastEmit > 1 / p.f) {
        state.current.waves.push({ x: state.current.sx, y: h / 2, t: state.current.time });
        state.current.lastEmit = state.current.time;
      }
    }

    // ground
    ctx.strokeStyle = C.gridStrong; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(0, h / 2); ctx.lineTo(w, h / 2); ctx.stroke();

    // wavefronts
    state.current.waves = state.current.waves.filter(wv => (state.current.time - wv.t) * p.c < Math.hypot(w, h) * 1.2);
    for (const wv of state.current.waves) {
      const r = (state.current.time - wv.t) * p.c;
      ctx.strokeStyle = p.vs > p.c ? C.red : C.blue;
      ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(wv.x, wv.y, r, 0, Math.PI * 2); ctx.stroke();
    }

    // Mach cone for supersonic
    if (p.vs > p.c) {
      const sinA = p.c / p.vs;
      const cosA = Math.sqrt(1 - sinA * sinA);
      const L = w;
      ctx.strokeStyle = C.red; ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(state.current.sx, h / 2);
      ctx.lineTo(state.current.sx - L * cosA, h / 2 - L * sinA);
      ctx.moveTo(state.current.sx, h / 2);
      ctx.lineTo(state.current.sx - L * cosA, h / 2 + L * sinA);
      ctx.stroke();
      label(ctx, `M = v/c = ${(p.vs / p.c).toFixed(2)}`, state.current.sx - 80, h / 2 - 16, { size: 11, color: C.red, bold: true });
    }

    // source
    ball(ctx, state.current.sx, h / 2, 8, p.vs > p.c ? C.red : C.blue);

    // observer (right side)
    const ox = w - 50, oy = h / 2;
    ctx.fillStyle = C.green; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ox, oy, 9, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    label(ctx, "наблюдатель", ox - 14, oy - 14, { size: 10, color: C.ink, align: "right" });

    // perceived frequency (observer at right, source moving right toward it)
    const fr = p.f * p.c / Math.max(p.c - p.vs, 1);
    const fb = p.f * p.c / (p.c + p.vs);

    hud(ctx, 14, 14, [
      `c (звук) = ${p.c.toFixed(0)} px/с`,
      `v (источник) = ${p.vs.toFixed(0)} px/с`,
      `f₀ = ${p.f.toFixed(2)} Гц`,
      `f впереди = ${fr.toFixed(2)} Гц`,
      `f сзади  = ${fb.toFixed(2)} Гц`,
      p.vs > p.c ? "⚠ сверхзвук — ударная волна" : "",
    ].filter(Boolean));
  });

  return (
    <SimShell
      title="Эффект Доплера"
      subtitle="Сжатие волн впереди источника, растяжение — позади"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
            <button className="btn" onClick={reset}>Сброс</button>
          </div>
          <Slider label="Скорость волны c" value={c} min={50} max={400} step={5} unit=" px/с" onChange={setC} />
          <Slider label="Скорость источника v" value={vs} min={0} max={500} step={5} unit=" px/с" onChange={setVs} />
          <Slider label="Частота источника f₀" value={f} min={0.5} max={6} step={0.1} unit=" Гц" onChange={setF} />
        </>
      }
      formulas={<>
        <div>f' = f · c / (c − v)  впереди</div>
        <div>f' = f · c / (c + v)  позади</div>
        <div>при v &gt; c — конус Маха</div>
      </>}
      description="Когда источник догоняет собственный звук — фронты сливаются в ударную волну (конус Маха)."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
