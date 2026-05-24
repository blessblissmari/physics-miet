import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, label, hud } from "../lib/draw";

export default function OhmsLaw() {
  const [U, setU] = useState(12);
  const [R, setR] = useState(4);
  const [running, setRunning] = useState(true);

  const params = useRef({ U, R, running });
  params.current = { U, R, running };

  // electrons travelling around the loop, parametrized by p ∈ [0,1]
  const electrons = useRef<number[]>(Array.from({ length: 30 }, (_, i) => i / 30));

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);

    const pad = 80;
    const x1 = pad, x2 = w - pad;
    const y1 = pad, y2 = h - pad;

    const I = p.U / Math.max(p.R, 0.01);
    const P = p.U * I;
    const speed = Math.min(Math.abs(I) * 0.05, 1.2) * (I >= 0 ? 1 : -1);

    if (p.running) {
      for (let i = 0; i < electrons.current.length; i++) {
        electrons.current[i] = (electrons.current[i] + speed * dt + 1) % 1;
      }
    }

    // resistor heat (visible glow + brown intensity)
    const heat = Math.min(1, P / 60);
    const resistorY = y1;
    const rx1 = x1 + 80, rx2 = x2 - 80;

    // wires
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x1, y1); ctx.lineTo(rx1, y1);
    ctx.moveTo(rx2, y1); ctx.lineTo(x2, y1);
    ctx.lineTo(x2, y2);
    ctx.lineTo(x1, y2);
    ctx.lineTo(x1, y1);
    ctx.stroke();

    // resistor zigzag with heat tint
    const rr = 18;
    const heatColor = `rgb(${180 + heat * 70}, ${130 - heat * 80}, ${60 - heat * 50})`;
    ctx.strokeStyle = heatColor; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(rx1, y1);
    const segs = 7;
    for (let i = 0; i < segs; i++) {
      const xi = rx1 + ((rx2 - rx1) / segs) * (i + 0.5);
      ctx.lineTo(xi, y1 + (i % 2 === 0 ? -rr : rr));
    }
    ctx.lineTo(rx2, y1);
    ctx.stroke();
    label(ctx, `R = ${p.R.toFixed(2)} Ом`, (rx1 + rx2) / 2, resistorY - 30, { size: 12, bold: true, align: "center", color: C.ink });

    // battery on bottom side
    const bx = (x1 + x2) / 2;
    ctx.strokeStyle = C.ink; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(bx - 16, y2 - 16); ctx.lineTo(bx - 16, y2 + 16);
    ctx.stroke();
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(bx + 16, y2 - 10); ctx.lineTo(bx + 16, y2 + 10);
    ctx.stroke();
    label(ctx, "+", bx + 16, y2 - 16, { size: 14, bold: true, align: "center", color: C.red });
    label(ctx, "−", bx - 16, y2 - 16, { size: 14, bold: true, align: "center", color: C.blue });
    label(ctx, `U = ${p.U.toFixed(1)} В`, bx, y2 + 36, { size: 12, bold: true, align: "center" });

    // electrons along the rectangle loop
    const perim = 2 * ((x2 - x1) + (y2 - y1));
    const segLens = [x2 - x1, y2 - y1, x2 - x1, y2 - y1];
    const posAt = (s: number) => {
      let acc = 0;
      // top: x1..x2 at y1 (current direction: + terminal pushes current. Conventional current flows
      // from + (right of battery) up the right wire, across top right→left, down left wire, across bottom)
      // We'll route electrons on the top going right→left for visual
      if (s < segLens[0]) return { x: x2 - s, y: y1, ax: -1, ay: 0 };
      acc += segLens[0];
      if (s < acc + segLens[1]) return { x: x1, y: y1 + (s - acc), ax: 0, ay: 1 };
      acc += segLens[1];
      if (s < acc + segLens[2]) return { x: x1 + (s - acc), y: y2, ax: 1, ay: 0 };
      acc += segLens[2];
      return { x: x2, y: y2 - (s - acc), ax: 0, ay: -1 };
    };

    for (const e of electrons.current) {
      const pt = posAt(e * perim);
      ctx.fillStyle = C.blue;
      ctx.strokeStyle = C.ink; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(pt.x, pt.y, 4, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }

    // ammeter (top right)
    const ay = y1, ax = (rx2 + x2) / 2;
    ctx.fillStyle = "#fff"; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(ax, ay, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    label(ctx, "A", ax, ay + 4, { size: 12, bold: true, align: "center" });
    label(ctx, `${I.toFixed(2)} А`, ax, ay - 26, { size: 11, bold: true, align: "center", color: C.red });

    // voltmeter (parallel to resistor, drawn above)
    const vx = (rx1 + rx2) / 2;
    const vy = y1 - 70;
    ctx.fillStyle = "#fff"; ctx.strokeStyle = C.ink;
    ctx.beginPath(); ctx.arc(vx, vy, 18, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    label(ctx, "V", vx, vy + 4, { size: 12, bold: true, align: "center" });
    label(ctx, `${p.U.toFixed(2)} В`, vx, vy - 26, { size: 11, bold: true, align: "center", color: C.blue });
    // voltmeter leads
    ctx.strokeStyle = C.inkSoft; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(rx1, y1); ctx.lineTo(rx1, vy); ctx.lineTo(vx - 18, vy);
    ctx.moveTo(rx2, y1); ctx.lineTo(rx2, vy); ctx.lineTo(vx + 18, vy);
    ctx.stroke(); ctx.setLineDash([]);

    hud(ctx, 14, 14, [
      `U = ${p.U.toFixed(2)} В`,
      `R = ${p.R.toFixed(2)} Ом`,
      `I = U/R = ${I.toFixed(3)} А`,
      `P = U·I = ${P.toFixed(2)} Вт`,
      P > 30 ? "⚠ резистор нагревается" : "",
    ].filter(Boolean));
  });

  return (
    <SimShell
      title="Закон Ома"
      subtitle="Простая цепь — напряжение, ток, сопротивление"
      controls={
        <>
          <button className="btn btn-primary w-full" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
          <Slider label="Напряжение U" value={U} min={0} max={30} step={0.5} unit=" В" onChange={setU} />
          <Slider label="Сопротивление R" value={R} min={0.5} max={30} step={0.1} unit=" Ом" onChange={setR} />
        </>
      }
      formulas={<>
        <div>I = U / R</div>
        <div>P = U · I = I²R = U²/R</div>
      </>}
      description="Скорость синих точек (электронов) ∝ ток. При большой мощности резистор начинает «нагреваться» — меняет цвет."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
