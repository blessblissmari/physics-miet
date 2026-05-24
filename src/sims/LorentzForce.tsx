import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, label, hud, ball, arrow } from "../lib/draw";

export default function LorentzForce() {
  const [B, setB] = useState(0.8);
  const [v0, setV0] = useState(80);
  const [q, setQ] = useState(1);
  const [m, setM] = useState(1);
  const [angle, setAngle] = useState(30);
  const [running, setRunning] = useState(true);

  const params = useRef({ B, v0, q, m, angle, running });
  params.current = { B, v0, q, m, angle, running };

  type V3 = { x: number; y: number; z: number };
  const state = useRef({
    p: { x: -200, y: 0, z: 0 } as V3,
    v: { x: 80 * Math.cos(0.5), y: 0, z: 80 * Math.sin(0.5) } as V3,
    trail: [] as V3[],
  });

  const reset = () => {
    const a = (params.current.angle * Math.PI) / 180;
    state.current = {
      p: { x: -200, y: 0, z: 0 },
      v: { x: params.current.v0 * Math.cos(a), y: 0, z: params.current.v0 * Math.sin(a) },
      trail: [],
    };
  };

  // isometric projection
  const project = (p: V3, cx: number, cy: number) => {
    const ix = cx + p.x * 0.9 + p.y * 0.5;
    const iy = cy - p.z + p.y * 0.25;
    return { x: ix, y: iy };
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);

    const cx = w / 2, cy = h / 2 + 30;

    // grid floor in isometric
    ctx.strokeStyle = "rgba(120,120,120,0.18)"; ctx.lineWidth = 1;
    for (let i = -6; i <= 6; i++) {
      const a1 = project({ x: i * 40, y: -240, z: 0 }, cx, cy);
      const a2 = project({ x: i * 40, y: 240, z: 0 }, cx, cy);
      ctx.beginPath(); ctx.moveTo(a1.x, a1.y); ctx.lineTo(a2.x, a2.y); ctx.stroke();
      const b1 = project({ x: -240, y: i * 40, z: 0 }, cx, cy);
      const b2 = project({ x: 240, y: i * 40, z: 0 }, cx, cy);
      ctx.beginPath(); ctx.moveTo(b1.x, b1.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();
    }

    // physics — Lorentz: F = q v × B, with B along +x
    if (p.running) {
      const sub = 6;
      const Bvec = { x: p.B, y: 0, z: 0 };
      for (let i = 0; i < sub; i++) {
        const ddt = dt / sub;
        const v = state.current.v;
        // v × B
        const Fx = (v.y * Bvec.z - v.z * Bvec.y);
        const Fy = (v.z * Bvec.x - v.x * Bvec.z);
        const Fz = (v.x * Bvec.y - v.y * Bvec.x);
        const factor = (p.q / p.m) * 1.5;
        v.x += Fx * factor * ddt; v.y += Fy * factor * ddt; v.z += Fz * factor * ddt;
        state.current.p.x += v.x * ddt;
        state.current.p.y += v.y * ddt;
        state.current.p.z += v.z * ddt;
      }
      state.current.trail.push({ ...state.current.p });
      if (state.current.trail.length > 800) state.current.trail.shift();
      // wrap x
      if (state.current.p.x > 220) state.current.p.x = -220;
    }

    // B-field axis (along +x)
    const Ba = project({ x: -240, y: 0, z: 0 }, cx, cy);
    const Bb = project({ x: 240, y: 0, z: 0 }, cx, cy);
    arrow(ctx, Ba.x, Ba.y, Bb.x, Bb.y, C.blue, 1.5);
    label(ctx, "B", Bb.x + 6, Bb.y, { size: 12, color: C.blue, bold: true });

    // B-field arrows along axis
    for (let i = -4; i <= 4; i++) {
      const a1 = project({ x: i * 50, y: 0, z: 0 }, cx, cy);
      const a2 = project({ x: i * 50 + 30, y: 0, z: 0 }, cx, cy);
      arrow(ctx, a1.x, a1.y, a2.x, a2.y, "rgba(44,111,176,0.5)", 1, 6);
    }

    // trail
    ctx.strokeStyle = C.red; ctx.lineWidth = 1.6;
    ctx.beginPath();
    state.current.trail.forEach((pt, i) => {
      const pr = project(pt, cx, cy);
      if (i === 0) ctx.moveTo(pr.x, pr.y); else ctx.lineTo(pr.x, pr.y);
    });
    ctx.stroke();

    const pr = project(state.current.p, cx, cy);
    ball(ctx, pr.x, pr.y, 7, p.q > 0 ? C.red : C.blue);

    // velocity arrow projected
    const tip = project({
      x: state.current.p.x + state.current.v.x * 0.5,
      y: state.current.p.y + state.current.v.y * 0.5,
      z: state.current.p.z + state.current.v.z * 0.5,
    }, cx, cy);
    arrow(ctx, pr.x, pr.y, tip.x, tip.y, C.green, 1.5);

    const v = Math.hypot(state.current.v.x, state.current.v.y, state.current.v.z);
    const vperp = Math.hypot(state.current.v.y, state.current.v.z);
    const r = Math.abs(p.m * vperp / (p.q * p.B || 1));
    hud(ctx, 14, 14, [
      `B = ${p.B.toFixed(2)} Тл  (вдоль x)`,
      `q = ${p.q > 0 ? "+" : ""}${p.q.toFixed(1)} э.з.`,
      `|v| = ${v.toFixed(1)}`,
      `r_Лармора = mv⊥/(qB) = ${r.toFixed(1)}`,
      "F = q·v × B → спираль",
    ]);
  });

  return (
    <SimShell
      title="Сила Лоренца"
      subtitle="Заряд в постоянном магнитном поле — винтовая траектория"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
            <button className="btn" onClick={reset}>Сброс</button>
          </div>
          <Slider label="Индукция B" value={B} min={0} max={3} step={0.05} unit=" Тл" onChange={setB} />
          <Slider label="Скорость v₀" value={v0} min={10} max={200} step={5} onChange={setV0} />
          <Slider label="Заряд q" value={q} min={-2} max={2} step={0.1} onChange={setQ} />
          <Slider label="Масса m" value={m} min={0.3} max={5} step={0.1} onChange={setM} />
          <Slider label="Угол v к B" value={angle} min={0} max={90} step={1} unit="°" onChange={setAngle} />
        </>
      }
      formulas={<>
        <div>F = q·(v × B)</div>
        <div>r = m·v⊥ / (|q|·B)</div>
        <div>v∥ = const → винт</div>
      </>}
      description="Поперечная компонента закручивает в окружность, продольная — летит вдоль B. Получается спираль."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
