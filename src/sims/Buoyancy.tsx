import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, arrow, label, hud } from "../lib/draw";

export default function Buoyancy() {
  const [rhoObj, setRhoObj] = useState(700);
  const [rhoLiq, setRhoLiq] = useState(1000);
  const [V, setV] = useState(0.001);
  const [g, setG] = useState(9.81);
  const [running, setRunning] = useState(true);

  const params = useRef({ rhoObj, rhoLiq, V, g, running });
  params.current = { rhoObj, rhoLiq, V, g, running };

  const state = useRef({ y: 0.5, vy: 0 });
  const reset = () => { state.current = { y: 0.5, vy: 0 }; };

  const ref = useCanvas((ctx, w, h, dt, t) => {
    const p = params.current;
    clear(ctx, w, h);

    const tankX = w * 0.15, tankY = h * 0.08, tankW = w * 0.7, tankH = h * 0.8;
    const waterTop = tankY + tankH * 0.18;

    // tank glass
    ctx.fillStyle = "#fff";
    ctx.fillRect(tankX, tankY, tankW, tankH);
    // water
    ctx.fillStyle = "#cfe6f4";
    ctx.fillRect(tankX, waterTop, tankW, tankH - (waterTop - tankY));
    // water surface ripple
    ctx.strokeStyle = C.waterDark; ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = tankX; x <= tankX + tankW; x += 4) {
      const yy = waterTop + Math.sin(x * 0.04 + t * 1.8) * 1.2;
      if (x === tankX) ctx.moveTo(x, yy); else ctx.lineTo(x, yy);
    }
    ctx.stroke();

    // tank outline
    ctx.strokeStyle = C.ink; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tankX, tankY); ctx.lineTo(tankX, tankY + tankH);
    ctx.lineTo(tankX + tankW, tankY + tankH); ctx.lineTo(tankX + tankW, tankY);
    ctx.stroke();

    // object as a cube
    const side = Math.cbrt(p.V) * 50 * 100;
    const size = Math.min(120, Math.max(30, side));
    const m = p.rhoObj * p.V;

    // physics
    
    
    // simpler: convert position to pixels and compare to waterTop
    // y world 0 = water surface, positive down
    const py = waterTop + state.current.y * 200;
    const top = py - size / 2;
    const bot = py + size / 2;
    const submerged = Math.max(0, Math.min(size, bot - waterTop));
    const Vsub = (submerged / size) * p.V;
    const Fb = p.rhoLiq * Vsub * p.g;
    const Fg = m * p.g;
    const Fnet = Fb - Fg;
    const drag = -1.5 * state.current.vy * (Vsub > 0 ? 1 : 0.1);

    if (p.running) {
      const sub = 4;
      for (let i = 0; i < sub; i++) {
        const ddt = dt / sub;
        const a = (Fnet + drag) / m;
        state.current.vy -= a * ddt; // net up reduces y (we use +y down in screen units)
        state.current.y += state.current.vy * ddt;
        if (state.current.y > 1.6) { state.current.y = 1.6; state.current.vy = 0; }
        if (state.current.y < -1.5) state.current.y = -1.5;
      }
    }

    const cx = tankX + tankW / 2;

    // object
    ctx.fillStyle = C.brown; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.fillRect(cx - size / 2, top, size, size);
    ctx.strokeRect(cx - size / 2 + 0.5, top + 0.5, size, size);

    // forces
    const sc = 0.05;
    arrow(ctx, cx, py, cx, py + Fg * sc, C.inkSoft, 2);
    label(ctx, `F_g = ${Fg.toFixed(2)} Н`, cx + 8, py + Fg * sc - 6, { size: 11, color: C.inkSoft });
    if (Fb > 0.01) {
      arrow(ctx, cx - 20, py, cx - 20, py - Fb * sc, C.blue, 2);
      label(ctx, `F_А = ${Fb.toFixed(2)} Н`, cx - 24, py - Fb * sc - 4, { size: 11, color: C.blue, align: "right" });
    }

    hud(ctx, 14, 14, [
      `ρ_тела  = ${p.rhoObj.toFixed(0)} кг/м³`,
      `ρ_жидк. = ${p.rhoLiq.toFixed(0)} кг/м³`,
      `V = ${(p.V * 1000).toFixed(2)} л`,
      `m = ${m.toFixed(3)} кг`,
      `F_А = ρgV_погр = ${Fb.toFixed(3)} Н`,
      `состояние: ${p.rhoObj < p.rhoLiq ? "плавает" : p.rhoObj > p.rhoLiq ? "тонет" : "взвешено"}`,
    ]);
  });

  return (
    <SimShell
      title="Выталкивающая сила"
      subtitle="Закон Архимеда"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
            <button className="btn" onClick={reset}>Сброс</button>
          </div>
          <Slider label="Плотность тела ρ" value={rhoObj} min={100} max={2500} step={10} unit=" кг/м³" onChange={setRhoObj} />
          <Slider label="Плотность жидкости" value={rhoLiq} min={300} max={2000} step={10} unit=" кг/м³" onChange={setRhoLiq} />
          <Slider label="Объём V" value={V} min={0.0001} max={0.005} step={0.0001} unit=" м³" onChange={setV} />
          <Slider label="Гравитация g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG} />
        </>
      }
      formulas={<>
        <div>F_А = ρ_ж · g · V_погр</div>
        <div>плавает: ρ_тела &lt; ρ_ж</div>
        <div>тонет: ρ_тела &gt; ρ_ж</div>
      </>}
      description="Сила Архимеда равна весу вытесненной жидкости. Плотности определяют: всплывёт, утонет или зависнет."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
