import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

type Shot = { points: { x:number; y:number; t:number }[]; alive: boolean; x:number; y:number; vx:number; vy:number; };

export default function Projectile() {
  const [v0, setV0] = useState(40);
  const [angle, setAngle] = useState(45);
  const [g, setG] = useState(9.81);
  const [drag, setDrag] = useState(0.02);
  const [airOn, setAirOn] = useState(true);
  const [mass, setMass] = useState(1);
  const [running, setRunning] = useState(true);
  const shotsRef = useRef<Shot[]>([]);
  const lastRef = useRef({ v0, angle });
  lastRef.current = { v0, angle };

  const fire = () => {
    const a = (lastRef.current.angle * Math.PI) / 180;
    shotsRef.current.push({
      points: [], alive: true,
      x: 0, y: 0,
      vx: lastRef.current.v0 * Math.cos(a),
      vy: lastRef.current.v0 * Math.sin(a),
    });
    if (shotsRef.current.length > 6) shotsRef.current.shift();
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    // background gradient sky → ground
    const sky = ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#0a1020"); sky.addColorStop(0.7,"#0d1828"); sky.addColorStop(1,"#1a2538");
    ctx.fillStyle = sky; ctx.fillRect(0,0,w,h);
    // grid
    ctx.strokeStyle = "rgba(94,234,212,0.06)"; ctx.lineWidth = 1;
    for (let x=0; x<w; x+=40){ ctx.beginPath(); ctx.moveTo(x,0); ctx.lineTo(x,h); ctx.stroke(); }
    for (let y=0; y<h; y+=40){ ctx.beginPath(); ctx.moveTo(0,y); ctx.lineTo(w,y); ctx.stroke(); }

    const ground = h - 60;
    // ground line glow
    const gg = ctx.createLinearGradient(0,ground,0,h);
    gg.addColorStop(0,"rgba(94,234,212,0.4)"); gg.addColorStop(1,"transparent");
    ctx.fillStyle = gg; ctx.fillRect(0,ground,w,h-ground);
    ctx.strokeStyle="#5eead4"; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(0,ground); ctx.lineTo(w,ground); ctx.stroke();

    const ox = 80, oy = ground;
    const scale = Math.min(w-160, 600) / 200; // 200 m horizontal

    // launcher
    ctx.save();
    ctx.translate(ox, oy);
    ctx.fillStyle = "#1a2538"; ctx.strokeStyle = "#5eead4"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(0,0,18,Math.PI,2*Math.PI); ctx.fill(); ctx.stroke();
    // barrel
    ctx.rotate(-angle*Math.PI/180);
    ctx.fillStyle="#2a3142";
    ctx.fillRect(0,-5,38,10);
    ctx.strokeRect(0,-5,38,10);
    ctx.restore();

    // initial velocity vector
    ctx.save();
    ctx.translate(ox, oy);
    const a = angle*Math.PI/180;
    const vx0 = v0*Math.cos(a)*scale*0.4, vy0 = -v0*Math.sin(a)*scale*0.4;
    ctx.strokeStyle = "#fbbf24"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0,0); ctx.lineTo(vx0,vy0); ctx.stroke();
    // arrowhead
    const ang = Math.atan2(vy0,vx0);
    ctx.beginPath(); ctx.moveTo(vx0,vy0);
    ctx.lineTo(vx0-10*Math.cos(ang-0.4), vy0-10*Math.sin(ang-0.4));
    ctx.lineTo(vx0-10*Math.cos(ang+0.4), vy0-10*Math.sin(ang+0.4));
    ctx.closePath(); ctx.fillStyle="#fbbf24"; ctx.fill();
    ctx.fillStyle="#fbbf24"; ctx.font="11px monospace";
    ctx.fillText(`v₀=${v0.toFixed(0)} м/с`, vx0+8, vy0);
    ctx.restore();

    // ideal trajectory (without drag) preview
    ctx.strokeStyle = "rgba(94,234,212,0.25)";
    ctx.setLineDash([4,4]); ctx.lineWidth=1;
    ctx.beginPath();
    for (let t=0; t<8; t+=0.05) {
      const xx = ox + v0*Math.cos(a)*t*scale;
      const yy = oy - (v0*Math.sin(a)*t - 0.5*g*t*t)*scale;
      if (yy>oy) break;
      if (t===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
    }
    ctx.stroke(); ctx.setLineDash([]);

    // step + draw shots
    for (const s of shotsRef.current) {
      if (s.alive && running) {
        const sub = 4;
        for (let i=0;i<sub;i++){
          const ddt = dt/sub;
          const v = Math.hypot(s.vx, s.vy);
          const k = airOn ? drag/mass : 0;
          const ax = -k*v*s.vx;
          const ay = -g - k*v*s.vy;
          s.vx += ax*ddt; s.vy += ay*ddt;
          s.x += s.vx*ddt; s.y += s.vy*ddt;
          if (s.y <= 0 && s.points.length>2) { s.alive = false; break; }
          s.points.push({x:s.x, y:s.y, t:0});
        }
        if (s.points.length>800) s.points.splice(0, s.points.length-800);
      }
      // trail
      ctx.beginPath();
      for (let i=0;i<s.points.length;i++){
        const p = s.points[i];
        const px = ox + p.x*scale; const py = oy - p.y*scale;
        if (i===0) ctx.moveTo(px,py); else ctx.lineTo(px,py);
      }
      const grad = ctx.createLinearGradient(ox, oy, ox+ s.x*scale, oy - s.y*scale);
      grad.addColorStop(0, "rgba(56,189,248,0.1)");
      grad.addColorStop(1, "#fbbf24");
      ctx.strokeStyle = grad; ctx.lineWidth = 2.5; ctx.stroke();
      // ball with glow
      const bx = ox + s.x*scale; const by = oy - s.y*scale;
      const rg = ctx.createRadialGradient(bx,by,0,bx,by,18);
      rg.addColorStop(0,"rgba(251,191,36,0.6)"); rg.addColorStop(1,"transparent");
      ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(bx,by,18,0,7); ctx.fill();
      ctx.fillStyle = "#fde68a"; ctx.beginPath(); ctx.arc(bx,by,6,0,7); ctx.fill();

      if (s.alive) {
        // velocity vector live
        const vs = 0.3*scale;
        ctx.strokeStyle = "#5eead4"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.moveTo(bx,by); ctx.lineTo(bx+s.vx*vs, by-s.vy*vs); ctx.stroke();
      }
    }

    // HUD
    const live = shotsRef.current.findLast?.(s=>s.alive) ?? shotsRef.current[shotsRef.current.length-1];
    ctx.fillStyle = "rgba(13,17,28,0.7)"; ctx.fillRect(w-180, 14, 166, live ? 88 : 44);
    ctx.strokeStyle = "rgba(94,234,212,0.3)"; ctx.strokeRect(w-180, 14, 166, live? 88 : 44);
    ctx.fillStyle = "#5eead4"; ctx.font = "11px monospace";
    ctx.fillText(`v₀ = ${v0.toFixed(1)} м/с`, w-170, 32);
    ctx.fillText(`α = ${angle.toFixed(0)}°`, w-170, 48);
    if (live) {
      ctx.fillStyle = "#fbbf24";
      ctx.fillText(`x = ${live.x.toFixed(1)} м`, w-170, 66);
      ctx.fillText(`y = ${Math.max(0,live.y).toFixed(1)} м`, w-170, 82);
      ctx.fillText(`|v|= ${Math.hypot(live.vx,live.vy).toFixed(1)} м/с`, w-170, 98);
    }
  }, [v0, angle, g, drag, airOn, mass, running]);

  return (
    <SimShell
      title="Движение снаряда"
      subtitle="Баллистика с честным сопротивлением воздуха (~v²)"
      controls={
        <>
          <div className="flex gap-2">
            <button className="btn btn-primary flex-1" onClick={fire}>Выстрел</button>
            <button className="btn" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
            <button className="btn" onClick={()=>{shotsRef.current=[];}}>Сброс</button>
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
      description="Сравните пунктирную параболу (без воздуха) с реальной траекторией — увидите, как квадратичное сопротивление «съедает» дальность и делает спуск круче подъёма."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
