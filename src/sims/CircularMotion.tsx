import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, arrow, ball, pivot, label, hud } from "../lib/draw";

export default function CircularMotion() {
  const [R, setR] = useState(2);
  const [omega, setOmega] = useState(2);
  const [m, setM] = useState(1);
  const [released, setReleased] = useState(false);
  const [showVecs, setShowVecs] = useState(true);

  const params = useRef({ R, omega, m, released, showVecs });
  params.current = { R, omega, m, released, showVecs };

  const state = useRef({ theta: 0, x: 0, y: 0, vx: 0, vy: 0, trail: [] as { x: number; y: number }[] });

  const reset = () => {
    setReleased(false);
    state.current = { theta: 0, x: 0, y: 0, vx: 0, vy: 0, trail: [] };
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    const cx = w / 2, cy = h / 2;
    const scale = Math.min(w, h) * 0.18;
    const Rp = p.R * scale;

    if (!p.released) {
      state.current.theta += p.omega * dt;
      const x = p.R * Math.cos(state.current.theta);
      const y = p.R * Math.sin(state.current.theta);
      state.current.vx = -p.omega * p.R * Math.sin(state.current.theta);
      state.current.vy = p.omega * p.R * Math.cos(state.current.theta);
      state.current.x = x; state.current.y = y;
    } else {
      state.current.x += state.current.vx * dt;
      state.current.y += state.current.vy * dt;
      state.current.trail.push({ x: state.current.x, y: state.current.y });
      if (state.current.trail.length > 200) state.current.trail.shift();
    }

    // circle path
    ctx.strokeStyle = C.gridStrong; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(cx, cy, Rp, 0, Math.PI * 2); ctx.stroke();

    pivot(ctx, cx, cy, 4);

    const bx = cx + state.current.x * scale;
    const by = cy - state.current.y * scale;

    // string/rod
    if (!p.released) {
      ctx.strokeStyle = C.rope; ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(bx, by); ctx.stroke();
    }

    // trail when released
    if (p.released && state.current.trail.length > 1) {
      ctx.strokeStyle = C.red; ctx.lineWidth = 1.6; ctx.setLineDash([4, 3]);
      ctx.beginPath();
      state.current.trail.forEach((pt, i) => {
        const xx = cx + pt.x * scale, yy = cy - pt.y * scale;
        if (i === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
      });
      ctx.stroke(); ctx.setLineDash([]);
    }

    if (p.showVecs) {
      // velocity
      arrow(ctx, bx, by, bx + state.current.vx * 25, by - state.current.vy * 25, C.blue, 1.8);
      label(ctx, "v", bx + state.current.vx * 25 + 6, by - state.current.vy * 25, { size: 11, color: C.blue });
      // centripetal acceleration (only if not released)
      if (!p.released) {
        const ax = -p.omega * p.omega * state.current.x;
        const ay = -p.omega * p.omega * state.current.y;
        arrow(ctx, bx, by, bx + ax * 18, by - ay * 18, C.orange, 1.8);
        label(ctx, "a_ц", bx + ax * 18 + 6, by - ay * 18, { size: 11, color: C.orange });
      }
    }

    ball(ctx, bx, by, 12, C.red);

    const v = Math.hypot(state.current.vx, state.current.vy);
    const ac = p.omega * p.omega * p.R;
    const Fc = p.m * ac;
    hud(ctx, 14, 14, [
      `R = ${p.R.toFixed(2)} м`,
      `ω = ${p.omega.toFixed(2)} рад/с`,
      `v = ωR = ${v.toFixed(2)} м/с`,
      `a_ц = ω²R = ${ac.toFixed(2)} м/с²`,
      `F_ц = ${Fc.toFixed(2)} Н`,
    ]);
  });

  return (
    <SimShell
      title="Движение по окружности"
      subtitle="Центростремительное ускорение и отпуск нити"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => setReleased(true)}>Отпустить</button>
            <button className="btn" onClick={reset}>Сброс</button>
          </div>
          <Slider label="Радиус R" value={R} min={0.5} max={3} step={0.05} unit=" м" onChange={setR} />
          <Slider label="Угловая скорость ω" value={omega} min={0.5} max={6} step={0.1} unit=" рад/с" onChange={setOmega} />
          <Slider label="Масса m" value={m} min={0.1} max={5} step={0.1} unit=" кг" onChange={setM} />
          <Toggle label="Векторы v и a" value={showVecs} onChange={setShowVecs} />
        </>
      }
      formulas={<>
        <div>v = ωR</div>
        <div>a_ц = ω²R = v²/R</div>
        <div>F_ц = m·a_ц</div>
      </>}
      description="Отпусти — нить «обрывается», тело улетает по касательной (1-й закон Ньютона)."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
