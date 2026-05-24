import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function LorentzForce() {
  const [B, setB] = useState(0.8);
  const [v0, setV0] = useState(80);
  const [q, setQ] = useState(1);
  const [m, setM] = useState(1);
  const [angle, setAngle] = useState(30); // velocity angle wrt B (B along x)
  const [running, setRunning] = useState(true);
  // Use 3D state, render isometric
  const state = useRef({ p: {x:-200,y:0,z:0}, v: {x:80*Math.cos(0.5), y:80*Math.sin(0.5), z:0}, trail: [] as {x:number;y:number;z:number}[] });

  const init = () => {
    const a = angle*Math.PI/180;
    state.current = {
      p: { x: -200, y: 0, z: 0 },
      v: { x: v0*Math.cos(a), y: 0, z: v0*Math.sin(a) },
      trail: []
    };
  };
  const reset = () => { init(); };

  // project 3D to 2D (isometric-ish)
  const proj = (p:{x:number;y:number;z:number}, w:number, h:number) => {
    const cx = w/2, cy = h/2;
    return { x: cx + p.x + p.z*0.4, y: cy + p.y - p.z*0.25 };
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);

    // B field grid — vectors pointing right
    ctx.strokeStyle="rgba(94,234,212,0.15)"; ctx.lineWidth=1;
    for (let yy=60; yy<h-60; yy+=50){
      for (let xx=40; xx<w-40; xx+=80){
        ctx.beginPath(); ctx.moveTo(xx-10,yy); ctx.lineTo(xx+10,yy); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(xx+10,yy);
        ctx.lineTo(xx+4,yy-4); ctx.lineTo(xx+4,yy+4); ctx.closePath();
        ctx.fillStyle="rgba(94,234,212,0.15)"; ctx.fill();
      }
    }
    ctx.fillStyle="rgba(94,234,212,0.4)"; ctx.font="12px monospace";
    ctx.fillText("B →", 20, 30);

    // physics: F = qv × B, B = (B,0,0)
    if (running) {
      const sub = 6;
      for (let i=0;i<sub;i++){
        const ddt = dt/sub;
        const v = state.current.v;
        // a = (q/m) * v × B = (q/m) * (vy*Bz - vz*By, vz*Bx - vx*Bz, vx*By - vy*Bx)
        // with B = (B,0,0): ax = 0, ay = -vz*B*(q/m), az = vy*B*(q/m)... wait recompute
        // v × B = (vy*0 - vz*0, vz*B - vx*0, vx*0 - vy*B) = (0, vz*B, -vy*B)
        const ax = 0;
        const ay = (q/m)*v.z*B*30;
        const az = -(q/m)*v.y*B*30;
        v.x += ax*ddt; v.y += ay*ddt; v.z += az*ddt;
        state.current.p.x += v.x*ddt;
        state.current.p.y += v.y*ddt;
        state.current.p.z += v.z*ddt;
      }
      state.current.trail.push({...state.current.p});
      if (state.current.trail.length > 600) state.current.trail.shift();
    }

    // trail
    ctx.beginPath();
    for (let i=0;i<state.current.trail.length;i++){
      const p = proj(state.current.trail[i], w, h);
      const a = i/state.current.trail.length;
      ctx.strokeStyle = `rgba(251,191,36,${a*0.8})`;
      if (i===0) ctx.moveTo(p.x,p.y);
      else { ctx.lineTo(p.x,p.y); ctx.stroke(); ctx.beginPath(); ctx.moveTo(p.x,p.y); }
    }

    // axes
    const orig = proj({x:0,y:0,z:0}, w, h);
    drawAxis(ctx, orig, proj({x:60,y:0,z:0},w,h), "#5eead4", "x (B)");
    drawAxis(ctx, orig, proj({x:0,y:60,z:0},w,h), "#fb7185", "y");
    drawAxis(ctx, orig, proj({x:0,y:0,z:60},w,h), "#38bdf8", "z");

    // particle
    const pp = proj(state.current.p, w, h);
    const rg = ctx.createRadialGradient(pp.x,pp.y,0,pp.x,pp.y,24);
    rg.addColorStop(0,`rgba(251,191,36,0.6)`); rg.addColorStop(1,"transparent");
    ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(pp.x,pp.y,24,0,7); ctx.fill();
    ctx.fillStyle = q>=0 ? "#fbbf24" : "#5eead4";
    ctx.beginPath(); ctx.arc(pp.x,pp.y,10,0,7); ctx.fill();
    ctx.fillStyle="#0a0d14"; ctx.font="bold 12px sans-serif"; ctx.textAlign="center";
    ctx.fillText(q>=0?"+":"−", pp.x, pp.y+4); ctx.textAlign="start";

    // HUD
    const vmag = Math.hypot(state.current.v.x, state.current.v.y, state.current.v.z);
    const vperp = Math.hypot(state.current.v.y, state.current.v.z);
    const r_g = m*vperp/(Math.abs(q)*B*30+0.001);
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,h-90,260,76);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,h-90,260,76);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`|v| = ${vmag.toFixed(1)}`, 22, h-70);
    ctx.fillText(`v_⊥ = ${vperp.toFixed(1)}, v_∥ = ${Math.abs(state.current.v.x).toFixed(1)}`, 22, h-54);
    ctx.fillText(`r_ц = mv_⊥/(qB) ≈ ${r_g.toFixed(1)}`, 22, h-38);
    ctx.fillStyle = "#fbbf24";
    ctx.fillText(`спираль (v ⊥ B → круг, v∥ → дрейф)`, 22, h-22);
  }, [B, q, m, running]);

  return (
    <SimShell title="Сила Лоренца" subtitle="Заряд в магнитном поле — спиральная траектория"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="Магн. поле B" value={B} min={0.1} max={3} step={0.05} unit=" Тл" onChange={setB}/>
        <Slider label="Скорость v₀" value={v0} min={20} max={200} step={5} onChange={v=>{setV0(v); init();}}/>
        <Slider label="Заряд q" value={q} min={-2} max={2} step={0.5} unit=" Кл" onChange={setQ}/>
        <Slider label="Масса m" value={m} min={0.5} max={5} step={0.1} onChange={setM}/>
        <Slider label="Угол v ∠ B" value={angle} min={0} max={90} step={1} unit="°" onChange={v=>{setAngle(v); init();}}/>
      </>}
      formulas={<>
        <div>F = qv × B</div>
        <div>r = mv_⊥/(|q|B)</div>
        <div>v_∥ — без изменения</div>
      </>}
      description="Поперечная скорость заворачивает заряд в окружность. Продольная — даёт дрейф. Вместе: спираль."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}

function drawAxis(ctx:CanvasRenderingContext2D, a:{x:number;y:number}, b:{x:number;y:number}, color:string, label:string){
  ctx.strokeStyle=color; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(a.x,a.y); ctx.lineTo(b.x,b.y); ctx.stroke();
  ctx.fillStyle=color; ctx.font="10px monospace";
  ctx.fillText(label, b.x+4, b.y+4);
}
