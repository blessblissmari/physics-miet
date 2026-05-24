import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, ground, arrow, ball, label, hud } from "../lib/draw";

export default function Collision() {
  const [m1, setM1] = useState(2);
  const [m2, setM2] = useState(1);
  const [v1, setV1] = useState(3);
  const [v2, setV2] = useState(-1);
  const [e, setE] = useState(1);
  const [running, setRunning] = useState(true);

  const params = useRef({ e, running });
  params.current = { e, running };

  const state = useRef({ x1: -3, x2: 3, v1: 3, v2: -1, m1: 2, m2: 1, collided: false });

  const reset = () => {
    state.current = { x1: -3, x2: 3, v1, v2, m1, m2, collided: false };
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    const groundY = h * 0.72;
    ground(ctx, 0, w, groundY);

    const cx = w / 2;
    const scale = Math.min(w, 800) / 14;

    const s = state.current;
    const r1 = 14 + Math.sqrt(s.m1) * 8;
    const r2 = 14 + Math.sqrt(s.m2) * 8;

    if (params.current.running) {
      const sub = 4;
      for (let i = 0; i < sub; i++) {
        const ddt = dt / sub;
        s.x1 += s.v1 * ddt; s.x2 += s.v2 * ddt;
        const gap = (s.x2 - s.x1) * scale - (r1 + r2);
        if (gap < 0 && s.v1 > s.v2) {
          // Resolve collision with coefficient of restitution e
          const u1 = s.v1, u2 = s.v2;
          const ee = params.current.e;
          const M = s.m1 + s.m2;
          s.v1 = (s.m1 * u1 + s.m2 * u2 - s.m2 * ee * (u1 - u2)) / M;
          s.v2 = (s.m1 * u1 + s.m2 * u2 + s.m1 * ee * (u1 - u2)) / M;
          s.collided = true;
          // separate
          const overlap = -gap / scale;
          s.x1 -= overlap / 2; s.x2 += overlap / 2;
        }
        // walls
        if (s.x1 * scale < -w / 2 + r1 + 10) { s.x1 = (-w / 2 + r1 + 10) / scale; s.v1 = Math.abs(s.v1); }
        if (s.x2 * scale > w / 2 - r2 - 10) { s.x2 = (w / 2 - r2 - 10) / scale; s.v2 = -Math.abs(s.v2); }
      }
    }

    const by = groundY - 16;
    const px1 = cx + s.x1 * scale, px2 = cx + s.x2 * scale;

    // velocity arrows
    arrow(ctx, px1, by - r1 - 14, px1 + s.v1 * 16, by - r1 - 14, C.red, 1.8);
    label(ctx, `v₁=${s.v1.toFixed(2)}`, px1, by - r1 - 22, { size: 11, color: C.red, align: "center" });
    arrow(ctx, px2, by - r2 - 14, px2 + s.v2 * 16, by - r2 - 14, C.blue, 1.8);
    label(ctx, `v₂=${s.v2.toFixed(2)}`, px2, by - r2 - 22, { size: 11, color: C.blue, align: "center" });

    ball(ctx, px1, by, r1, C.red);
    label(ctx, `m₁`, px1, by + 4, { color: "#fff", bold: true, size: 12, align: "center" });
    ball(ctx, px2, by, r2, C.blue);
    label(ctx, `m₂`, px2, by + 4, { color: "#fff", bold: true, size: 12, align: "center" });

    // momentum + energy
    const P = s.m1 * s.v1 + s.m2 * s.v2;
    const E = 0.5 * (s.m1 * s.v1 ** 2 + s.m2 * s.v2 ** 2);
    const e0 = 0.5 * (m1 * v1 ** 2 + m2 * v2 ** 2);
    hud(ctx, 14, 14, [
      `e = ${params.current.e.toFixed(2)}  ${params.current.e === 1 ? "(упругий)" : params.current.e === 0 ? "(абс. неупругий)" : "(частично упругий)"}`,
      `p = ${P.toFixed(3)} кг·м/с`,
      `E = ${E.toFixed(3)} Дж`,
      `E/E₀ = ${(E / Math.max(e0, 1e-6) * 100).toFixed(1)} %`,
    ]);
  });

  return (
    <SimShell
      title="Столкновение шаров"
      subtitle="Сохранение импульса · коэффициент восстановления"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={reset}>Запуск</button>
            <button className="btn" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
          </div>
          <Slider label="Масса m₁" value={m1} min={0.5} max={8} step={0.1} unit=" кг" onChange={setM1} />
          <Slider label="Масса m₂" value={m2} min={0.5} max={8} step={0.1} unit=" кг" onChange={setM2} />
          <Slider label="v₁₀" value={v1} min={-5} max={5} step={0.1} unit=" м/с" onChange={setV1} />
          <Slider label="v₂₀" value={v2} min={-5} max={5} step={0.1} unit=" м/с" onChange={setV2} />
          <Slider label="Коэф. восстановления e" value={e} min={0} max={1} step={0.05} onChange={setE} />
        </>
      }
      formulas={<>
        <div>p = m₁v₁ + m₂v₂ = const</div>
        <div>v₁' = (m₁v₁ + m₂v₂ − m₂e(v₁−v₂)) / M</div>
        <div>v₂' = (m₁v₁ + m₂v₂ + m₁e(v₁−v₂)) / M</div>
      </>}
      description="e = 1 — энергия сохраняется. e = 0 — шары слипаются. Между — реалистичный частично упругий удар."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
