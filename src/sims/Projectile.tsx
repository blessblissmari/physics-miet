import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";
import { C, clear, grid, ground, arrow, ball, hud, label } from "../lib/draw";

type Shot = { points: { x: number; y: number }[]; alive: boolean; x: number; y: number; vx: number; vy: number };

export default function Projectile() {
  const [v0, setV0] = useState(40);
  const [angle, setAngle] = useState(45);
  const [g, setG] = useState(9.81);
  const [drag, setDrag] = useState(0.02);
  const [airOn, setAirOn] = useState(true);
  const [mass, setMass] = useState(1);
  const [running, setRunning] = useState(true);
  const shots = useRef<Shot[]>([]);

  const params = useRef({ v0, angle, g, drag, airOn, mass, running });
  params.current = { v0, angle, g, drag, airOn, mass, running };

  const fire = () => {
    const a = (params.current.angle * Math.PI) / 180;
    shots.current.push({
      points: [], alive: true, x: 0, y: 0,
      vx: params.current.v0 * Math.cos(a),
      vy: params.current.v0 * Math.sin(a),
    });
    if (shots.current.length > 6) shots.current.shift();
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    const p = params.current;
    clear(ctx, w, h);
    grid(ctx, w, h, 40);

    const groundY = h - 60;
    ground(ctx, 0, w, groundY);

    const ox = 80, oy = groundY;
    const scale = Math.min(w - 160, 600) / 200;

    // launcher
    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = C.steel; ctx.strokeStyle = C.ink; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(0, 0, 16, Math.PI, 2 * Math.PI); ctx.fill(); ctx.stroke();
    ctx.rotate(-p.angle * Math.PI / 180);
    ctx.fillStyle = C.woodDark;
    ctx.fillRect(0, -5, 38, 10);
    ctx.strokeRect(0, -5, 38, 10);
    ctx.restore();

    // angle arc
    ctx.strokeStyle = C.inkSoft; ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(ox, oy, 36, -p.angle * Math.PI / 180, 0);
    ctx.stroke();
    label(ctx, `α = ${p.angle.toFixed(0)}°`, ox + 42, oy - 4, { size: 11, color: C.inkSoft });

    // initial velocity vector
    const a = p.angle * Math.PI / 180;
    const vx0 = p.v0 * Math.cos(a) * scale * 0.5;
    const vy0 = -p.v0 * Math.sin(a) * scale * 0.5;
    arrow(ctx, ox, oy, ox + vx0, oy + vy0, C.red, 2);
    label(ctx, `v₀ = ${p.v0.toFixed(0)} м/с`, ox + vx0 + 8, oy + vy0 + 4, { size: 11, color: C.red, bold: true });

    // ideal trajectory (without drag)
    ctx.strokeStyle = C.inkSoft;
    ctx.setLineDash([4, 4]); ctx.lineWidth = 1;
    ctx.beginPath();
    for (let t = 0; t < 8; t += 0.04) {
      const xx = ox + p.v0 * Math.cos(a) * t * scale;
      const yy = oy - (p.v0 * Math.sin(a) * t - 0.5 * p.g * t * t) * scale;
      if (yy > oy) break;
      if (t === 0) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy);
    }
    ctx.stroke(); ctx.setLineDash([]);

    // step + draw shots
    for (const s of shots.current) {
      if (s.alive && p.running) {
        const sub = 4;
        for (let i = 0; i < sub; i++) {
          const ddt = dt / sub;
          const vv = Math.hypot(s.vx, s.vy);
          const k = p.airOn ? p.drag / p.mass : 0;
          s.vx += -k * vv * s.vx * ddt;
          s.vy += (-p.g - k * vv * s.vy) * ddt;
          s.x += s.vx * ddt; s.y += s.vy * ddt;
          if (s.y <= 0 && s.points.length > 2) { s.alive = false; break; }
          s.points.push({ x: s.x, y: s.y });
        }
        if (s.points.length > 800) s.points.splice(0, s.points.length - 800);
      }
      // trail
      ctx.strokeStyle = C.red; ctx.lineWidth = 2;
      ctx.beginPath();
      for (let i = 0; i < s.points.length; i++) {
        const pt = s.points[i];
        const px = ox + pt.x * scale, py = oy - pt.y * scale;
        if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
      }
      ctx.stroke();
      // ball
      const bx = ox + s.x * scale, by = oy - s.y * scale;
      ball(ctx, bx, by, 7, C.red);
      // live velocity vector
      if (s.alive) {
        arrow(ctx, bx, by, bx + s.vx * 0.3 * scale, by - s.vy * 0.3 * scale, C.blue, 1.5, 7);
      }
    }

    // HUD
    const live = shots.current.findLast?.(s => s.alive) ?? shots.current[shots.current.length - 1];
    const lines = [`v₀ = ${p.v0.toFixed(1)} м/с`, `α  = ${p.angle.toFixed(0)}°`];
    if (live) lines.push(`x = ${live.x.toFixed(1)} м`, `y = ${Math.max(0, live.y).toFixed(1)} м`, `|v| = ${Math.hypot(live.vx, live.vy).toFixed(1)} м/с`);
    hud(ctx, w - 200, 12, lines);
  });

  return (
    <SimShell
      title="Движение снаряда"
      subtitle="Баллистика с квадратичным сопротивлением воздуха"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={fire}>Выстрел</button>
            <button className="btn" onClick={() => setRunning(r => !r)}>{running ? "Пауза" : "Пуск"}</button>
            <button className="btn" onClick={() => { shots.current = []; }}>Сброс</button>
          </div>
          <Slider label="Начальная скорость v₀" value={v0} min={5} max={80} step={1} unit=" м/с" onChange={setV0} />
          <Slider label="Угол α" value={angle} min={0} max={90} step={1} unit="°" onChange={setAngle} />
          <Slider label="Гравитация g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG} />
          <Toggle label="Сопротивление воздуха" value={airOn} onChange={setAirOn} />
          <Slider label="Коэф. сопротивления k" value={drag} min={0} max={0.1} step={0.005} onChange={setDrag} />
          <Slider label="Масса m" value={mass} min={0.1} max={5} step={0.1} unit=" кг" onChange={setMass} />
        </>
      }
      formulas={<>
        <div>aₓ = −(k/m)·|v|·vₓ</div>
        <div>a_y = −g − (k/m)·|v|·v_y</div>
        <div>R₀ = v₀²·sin(2α)/g</div>
      </>}
      description="Пунктир — траектория без воздуха. Сплошная — с сопротивлением. Квадратичное трение «съедает» дальность и делает спуск круче подъёма."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
