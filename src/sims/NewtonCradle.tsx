import { useRef, useState, useEffect } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, hatched, ball, label, hud } from "../lib/draw";

export default function NewtonCradle() {
  const [N, setN] = useState(5);
  const [pulled, setPulled] = useState(1);
  const [angle0, setAngle0] = useState(45);
  const [damp, setDamp] = useState(0.003);
  const [g, setG] = useState(9.81);
  const [running, setRunning] = useState(true);

  const params = useRef({ damp, g, running, N });
  params.current = { damp, g, running, N };

  const balls = useRef<{ theta: number; omega: number }[]>([]);

  const initBalls = (n: number, pulledCount: number, ang: number) => {
    balls.current = Array.from({ length: n }, (_, i) => ({
      theta: i < pulledCount ? -ang * Math.PI / 180 : 0,
      omega: 0,
    }));
  };

  useEffect(() => { initBalls(N, pulled, angle0); }, [N, pulled, angle0]);

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    const n = balls.current.length;
    const ballR = Math.min(20, (w * 0.7) / (n * 2.4));
    const spacing = ballR * 2 + 1;
    const startX = w / 2 - spacing * (n - 1) / 2;
    const ceilY = 50;
    const L = 180;

    hatched(ctx, startX - 30, 16, spacing * (n - 1) + 60, 14, "bottom");

    if (p.running) {
      const sub = 8;
      for (let i = 0; i < sub; i++) {
        const ddt = dt / sub;
        for (const b of balls.current) {
          const a = -(p.g / (L / 60)) * Math.sin(b.theta) - p.damp * b.omega;
          b.omega += a * ddt; b.theta += b.omega * ddt;
        }
        // collisions: when adjacent balls touch and moving toward each other → swap velocities (elastic equal masses)
        for (let j = 0; j < n - 1; j++) {
          const a = balls.current[j], bb = balls.current[j + 1];
          const xa = Math.sin(a.theta), xb = Math.sin(bb.theta);
          // approximate horizontal positions vs spacing
          const dx = (startX + (j + 1) * spacing + xb * L) - (startX + j * spacing + xa * L);
          if (dx <= ballR * 2 && (a.omega - bb.omega) > 0) {
            const t = a.omega; a.omega = bb.omega; bb.omega = t;
          }
        }
      }
    }

    for (let i = 0; i < n; i++) {
      const b = balls.current[i];
      const px = startX + i * spacing;
      const bx = px + Math.sin(b.theta) * L;
      const by = ceilY + Math.cos(b.theta) * L;
      // string
      ctx.strokeStyle = C.rope; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(px, ceilY); ctx.lineTo(bx, by); ctx.stroke();
      ball(ctx, bx, by, ballR, "#c0c4ce", C.ink);
      // highlight gives metallic look
      ctx.fillStyle = "rgba(255,255,255,0.55)";
      ctx.beginPath(); ctx.arc(bx - ballR * 0.4, by - ballR * 0.4, ballR * 0.3, 0, Math.PI * 2); ctx.fill();
    }

    let P = 0, E = 0;
    for (const b of balls.current) { P += b.omega; E += 0.5 * b.omega ** 2 + p.g * (L / 60) * (1 - Math.cos(b.theta)); }
    hud(ctx, 14, 14, [
      `N = ${n}`,
      `p_total ≈ ${P.toFixed(3)}`,
      `E_total ≈ ${E.toFixed(3)}`,
    ]);
    label(ctx, "сохранение импульса и энергии при упругих ударах", 14, h - 14, { size: 11, color: C.inkSoft });
  });

  return (
    <SimShell
      title="Маятник Ньютона"
      subtitle="Цепочка упругих столкновений"
      controls={
        <>
          <button className="btn btn-primary w-full" onClick={() => initBalls(N, pulled, angle0)}>Запуск</button>
          <Slider label="Количество шаров N" value={N} min={3} max={7} step={1} onChange={(v) => setN(Math.round(v))} />
          <Slider label="Поднято шаров" value={pulled} min={1} max={Math.max(1, N - 1)} step={1} onChange={(v) => setPulled(Math.round(v))} />
          <Slider label="Угол подъёма" value={angle0} min={10} max={70} step={1} unit="°" onChange={setAngle0} />
          <Slider label="Затухание" value={damp} min={0} max={0.05} step={0.001} onChange={setDamp} />
          <Slider label="Гравитация g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG} />
          <button className="btn w-full" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
        </>
      }
      formulas={<>
        <div>m₁v₁ = m₁v₁' + m₂v₂' (импульс)</div>
        <div>½m₁v₁² = ½m₁v₁'² + ½m₂v₂'² (энергия)</div>
        <div>⟹ при m₁ = m₂: v₁' = 0, v₂' = v₁</div>
      </>}
      description="Поднимите 1, 2 или 3 шара — увидите, как ровно столько же выскакивает с другой стороны."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
