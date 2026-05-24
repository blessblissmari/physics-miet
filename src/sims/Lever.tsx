import { useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, label, hud, ball, ground } from "../lib/draw";
import { useRef } from "react";

export default function Lever() {
  const [m1, setM1] = useState(3);
  const [m2, setM2] = useState(1);
  const [a1, setA1] = useState(1);
  const [a2, setA2] = useState(3);

  const params = useRef({ m1, m2, a1, a2 });
  params.current = { m1, m2, a1, a2 };

  // smooth tilt animation
  const tilt = useRef(0);

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    const cx = w / 2, cy = h * 0.55;
    const scale = Math.min(w * 0.32 / Math.max(p.a1, p.a2, 1), 110);

    const tau1 = p.m1 * p.a1;
    const tau2 = p.m2 * p.a2;
    const balanced = Math.abs(tau1 - tau2) < 0.02;

    // target tilt: positive if right side heavier (tau2 > tau1)
    const target = Math.atan2(tau2 - tau1, (p.m1 + p.m2) * 8) * 0.5;
    tilt.current += (target - tilt.current) * Math.min(1, dt * 5);

    // ground
    ground(ctx, 0, w, h - 50);

    // fulcrum
    ctx.fillStyle = "#9aa19e"; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx - 28, h - 50); ctx.lineTo(cx + 28, h - 50);
    ctx.closePath(); ctx.fill(); ctx.stroke();

    // beam
    const beamL = Math.max(p.a1, p.a2) * scale + 80;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt.current);
    ctx.fillStyle = C.wood; ctx.strokeStyle = C.woodDark; ctx.lineWidth = 1.5;
    ctx.fillRect(-beamL, -6, beamL * 2, 12);
    ctx.strokeRect(-beamL + 0.5, -6 + 0.5, beamL * 2, 12);

    // tick marks
    ctx.strokeStyle = C.ink; ctx.lineWidth = 1;
    for (let i = -Math.floor(beamL / scale); i <= Math.floor(beamL / scale); i++) {
      const x = i * scale;
      ctx.beginPath(); ctx.moveTo(x, -6); ctx.lineTo(x, -10); ctx.stroke();
    }

    // weights as boxes
    const drawWeight = (x: number, m: number, color: string, name: string) => {
      const size = 18 + Math.sqrt(m) * 12;
      ctx.fillStyle = color; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
      ctx.fillRect(x - size / 2, -6 - size, size, size);
      ctx.strokeRect(x - size / 2 + 0.5, -6 - size + 0.5, size, size);
      label(ctx, name, x, -6 - size / 2 + 4, { color: "#fff", bold: true, align: "center", size: 12 });
    };
    drawWeight(-p.a1 * scale, p.m1, C.red, "m₁");
    drawWeight(p.a2 * scale, p.m2, C.blue, "m₂");

    ctx.restore();

    // arc labels for arms
    ctx.strokeStyle = C.blue; ctx.lineWidth = 1;
    ctx.setLineDash([3, 3]);
    ctx.beginPath(); ctx.moveTo(cx - p.a1 * scale, cy + 24); ctx.lineTo(cx, cy + 24); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, cy + 24); ctx.lineTo(cx + p.a2 * scale, cy + 24); ctx.stroke();
    ctx.setLineDash([]);
    label(ctx, `a₁ = ${p.a1.toFixed(2)} м`, cx - p.a1 * scale / 2, cy + 36, { size: 11, color: C.blue, align: "center" });
    label(ctx, `a₂ = ${p.a2.toFixed(2)} м`, cx + p.a2 * scale / 2, cy + 36, { size: 11, color: C.blue, align: "center" });

    ball(ctx, cx, cy, 3, C.ink, C.ink);

    hud(ctx, 14, 14, [
      `τ₁ = m₁·a₁ = ${tau1.toFixed(2)} Н·м`,
      `τ₂ = m₂·a₂ = ${tau2.toFixed(2)} Н·м`,
      `Δτ = ${(tau1 - tau2).toFixed(2)}`,
      balanced ? "✓ равновесие" : tau1 > tau2 ? "↻ перевес слева" : "↺ перевес справа",
    ]);
  });

  return (
    <SimShell
      title="Рычаг"
      subtitle="Условие равновесия моментов"
      controls={
        <>
          <Slider label="Масса m₁" value={m1} min={0.5} max={10} step={0.1} unit=" кг" onChange={setM1} />
          <Slider label="Плечо a₁" value={a1} min={0.2} max={4} step={0.05} unit=" м" onChange={setA1} />
          <Slider label="Масса m₂" value={m2} min={0.5} max={10} step={0.1} unit=" кг" onChange={setM2} />
          <Slider label="Плечо a₂" value={a2} min={0.2} max={4} step={0.05} unit=" м" onChange={setA2} />
        </>
      }
      formulas={<>
        <div>τ = F·a</div>
        <div>Условие: m₁·a₁ = m₂·a₂</div>
      </>}
      description="Правило моментов Архимеда. Поиграйте — больше плечо компенсирует меньшую массу."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
