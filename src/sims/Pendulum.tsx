import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function Pendulum() {
  const [L, setL] = useState(1.5);
  const [g, setG] = useState(9.81);
  const [damp, setDamp] = useState(0.05);
  const [theta0, setTheta0] = useState(45);
  const [showPhase, setShowPhase] = useState(true);
  const [running, setRunning] = useState(true);
  const state = useRef({ theta: theta0*Math.PI/180, omega: 0, trail: [] as {x:number;y:number}[] });

  const reset = () => {
    state.current.theta = theta0*Math.PI/180;
    state.current.omega = 0;
    state.current.trail = [];
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    // bg
    const sky = ctx.createLinearGradient(0,0,0,h);
    sky.addColorStop(0,"#0a1020"); sky.addColorStop(1,"#060810");
    ctx.fillStyle = sky; ctx.fillRect(0,0,w,h);

    if (running) {
      const sub = 8; const ddt = dt/sub;
      for (let i=0;i<sub;i++){
        const a = -(g/L)*Math.sin(state.current.theta) - damp*state.current.omega;
        state.current.omega += a*ddt;
        state.current.theta += state.current.omega*ddt;
      }
    }

    const cx = w*0.4, cy = h*0.2;
    const scale = Math.min(w*0.4, h*0.55) / L;
    const bx = cx + Math.sin(state.current.theta)*L*scale;
    const by = cy + Math.cos(state.current.theta)*L*scale;

    state.current.trail.push({x:bx,y:by});
    if (state.current.trail.length > 200) state.current.trail.shift();

    // arc reference
    ctx.strokeStyle = "rgba(94,234,212,0.15)"; ctx.setLineDash([3,5]); ctx.lineWidth=1;
    ctx.beginPath(); ctx.arc(cx,cy, L*scale, 0, Math.PI); ctx.stroke();
    ctx.setLineDash([]);

    // pivot
    ctx.fillStyle = "#2a3142"; ctx.strokeStyle="#5eead4";
    ctx.fillRect(cx-30,cy-8,60,8); ctx.strokeRect(cx-30,cy-8,60,8);
    ctx.beginPath(); ctx.arc(cx,cy,5,0,7); ctx.fillStyle="#5eead4"; ctx.fill();

    // trail
    ctx.beginPath();
    for (let i=0;i<state.current.trail.length;i++){
      const p = state.current.trail[i];
      const al = i/state.current.trail.length;
      if (i===0) ctx.moveTo(p.x,p.y);
      else {
        ctx.strokeStyle = `rgba(94,234,212,${al*0.4})`;
        ctx.lineWidth = 1.5;
        ctx.lineTo(p.x,p.y);
        ctx.stroke();
        ctx.beginPath(); ctx.moveTo(p.x,p.y);
      }
    }

    // rod
    ctx.strokeStyle = "#5eead4"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(bx,by); ctx.stroke();

    // bob glow + body
    const rg = ctx.createRadialGradient(bx,by,0,bx,by,40);
    rg.addColorStop(0,"rgba(94,234,212,0.5)"); rg.addColorStop(1,"transparent");
    ctx.fillStyle = rg; ctx.beginPath(); ctx.arc(bx,by,40,0,7); ctx.fill();
    const g2 = ctx.createRadialGradient(bx-5,by-5,2,bx,by,18);
    g2.addColorStop(0,"#a7f3d0"); g2.addColorStop(1,"#0d9488");
    ctx.fillStyle = g2; ctx.beginPath(); ctx.arc(bx,by,16,0,7); ctx.fill();

    // force vectors
    const fScale = 30;
    // gravity
    ctx.strokeStyle="#fb7185"; ctx.lineWidth=2;
    arrow(ctx,bx,by,bx,by+fScale,"#fb7185","mg");
    // tension component along rod
    const tx = cx-bx, ty = cy-by; const tl = Math.hypot(tx,ty);
    const tn = g*Math.cos(state.current.theta)*fScale/g;
    arrow(ctx,bx,by,bx+tx/tl*tn, by+ty/tl*tn, "#5eead4","T");

    // phase portrait inset
    if (showPhase) {
      const px=w-220, py=h-180, pw=200, ph=160;
      ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(px,py,pw,ph);
      ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(px,py,pw,ph);
      ctx.fillStyle="#5eead4"; ctx.font="10px monospace";
      ctx.fillText("фазовый портрет θ vs ω", px+8, py+14);
      ctx.strokeStyle="rgba(94,234,212,0.2)";
      ctx.beginPath(); ctx.moveTo(px,py+ph/2); ctx.lineTo(px+pw,py+ph/2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px+pw/2,py); ctx.lineTo(px+pw/2,py+ph); ctx.stroke();
      // dot
      const tNorm = state.current.theta/Math.PI;
      const oNorm = state.current.omega/8;
      const dx = px+pw/2 + tNorm*(pw/2 - 6);
      const dy = py+ph/2 - oNorm*(ph/2 - 6);
      ctx.fillStyle = "#fbbf24"; ctx.beginPath(); ctx.arc(dx,dy,4,0,7); ctx.fill();
    }

    // HUD
    const T = 2*Math.PI*Math.sqrt(L/g);
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,180,76);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,180,76);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`θ = ${(state.current.theta*180/Math.PI).toFixed(1)}°`, 22, 34);
    ctx.fillText(`ω = ${state.current.omega.toFixed(2)} рад/с`, 22, 50);
    ctx.fillText(`T(мал. угл.) = ${T.toFixed(2)} с`, 22, 66);
    ctx.fillText(`E ≈ ${(0.5*L*L*state.current.omega**2 + g*L*(1-Math.cos(state.current.theta))).toFixed(2)} Дж/кг`, 22, 82);
  }, [L,g,damp,running,showPhase]);

  return (
    <SimShell title="Простой маятник" subtitle="Нелинейное уравнение: θ̈ = −(g/L)·sin θ − γω"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="Длина L" value={L} min={0.3} max={3} step={0.05} unit=" м" onChange={setL}/>
        <Slider label="Гравитация g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG}/>
        <Slider label="Затухание γ" value={damp} min={0} max={0.5} step={0.01} onChange={setDamp}/>
        <Slider label="Начальный угол θ₀" value={theta0} min={-90} max={90} step={1} unit="°" onChange={v=>{setTheta0(v); state.current.theta=v*Math.PI/180; state.current.omega=0;}}/>
        <Toggle label="Фазовый портрет" value={showPhase} onChange={setShowPhase}/>
      </>}
      formulas={<>
        <div>θ̈ + γθ̇ + (g/L)sin θ = 0</div>
        <div>T ≈ 2π√(L/g) (мал. угол)</div>
      </>}
      description="Большие углы — формула T=2π√(L/g) уже привирает. Включите затухание — увидите спираль в фазовом портрете."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}

function arrow(ctx:CanvasRenderingContext2D, x1:number,y1:number,x2:number,y2:number,color:string,label?:string){
  ctx.strokeStyle=color; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  const a = Math.atan2(y2-y1, x2-x1);
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(x2,y2);
  ctx.lineTo(x2-8*Math.cos(a-0.4), y2-8*Math.sin(a-0.4));
  ctx.lineTo(x2-8*Math.cos(a+0.4), y2-8*Math.sin(a+0.4));
  ctx.closePath(); ctx.fill();
  if (label) { ctx.font="11px monospace"; ctx.fillText(label, x2+6, y2+4); }
}
