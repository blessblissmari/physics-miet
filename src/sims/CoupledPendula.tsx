import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function CoupledPendula() {
  const [L, setL] = useState(1.4);
  const [g, setG] = useState(9.81);
  const [kc, setKc] = useState(2.5);
  const [damp, setDamp] = useState(0.02);
  const [theta1_0, setTheta1_0] = useState(30);
  const [theta2_0, setTheta2_0] = useState(0);
  const [running, setRunning] = useState(true);
  const state = useRef({ t1: 0.5, t2: 0, w1: 0, w2: 0, hist1: [] as number[], hist2: [] as number[] });

  const reset = () => {
    state.current.t1 = theta1_0*Math.PI/180;
    state.current.t2 = theta2_0*Math.PI/180;
    state.current.w1 = state.current.w2 = 0;
    state.current.hist1 = []; state.current.hist2 = [];
  };

  const ref = useCanvas((ctx, w, h, dt) => {
    ctx.fillStyle = "#06080e"; ctx.fillRect(0,0,w,h);

    if (running) {
      const sub=10;
      for (let i=0;i<sub;i++){
        const ddt = dt/sub;
        const s = state.current;
        const a1 = -(g/L)*Math.sin(s.t1) - kc*(s.t1-s.t2) - damp*s.w1;
        const a2 = -(g/L)*Math.sin(s.t2) - kc*(s.t2-s.t1) - damp*s.w2;
        s.w1 += a1*ddt; s.w2 += a2*ddt;
        s.t1 += s.w1*ddt; s.t2 += s.w2*ddt;
      }
      state.current.hist1.push(state.current.t1);
      state.current.hist2.push(state.current.t2);
      if (state.current.hist1.length > 500) { state.current.hist1.shift(); state.current.hist2.shift(); }
    }

    const cx1 = w*0.28, cx2 = w*0.55, cy = h*0.18;
    const scale = Math.min(h*0.5, 220);
    const b1x = cx1 + Math.sin(state.current.t1)*scale, b1y = cy + Math.cos(state.current.t1)*scale;
    const b2x = cx2 + Math.sin(state.current.t2)*scale, b2y = cy + Math.cos(state.current.t2)*scale;

    // ceiling
    ctx.fillStyle="#2a3142"; ctx.strokeStyle="#5eead4";
    ctx.fillRect(cx1-30, cy-10, cx2-cx1+60, 8);
    ctx.strokeRect(cx1-30, cy-10, cx2-cx1+60, 8);

    // coupling spring between bobs
    drawSpring(ctx, b1x, b1y, b2x, b2y, 14, "#fbbf24");

    // pendulum 1
    ctx.strokeStyle="#5eead4"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(cx1,cy); ctx.lineTo(b1x,b1y); ctx.stroke();
    drawBob(ctx, b1x, b1y, "#5eead4");
    // pendulum 2
    ctx.beginPath(); ctx.moveTo(cx2,cy); ctx.lineTo(b2x,b2y); ctx.stroke();
    drawBob(ctx, b2x, b2y, "#38bdf8");

    // history plots
    const px=w*0.7, py=60, pw=w*0.26, ph=h*0.35;
    drawPlot(ctx, px, py, pw, ph, state.current.hist1, "#5eead4", "θ₁(t)");
    drawPlot(ctx, px, py+ph+20, pw, ph, state.current.hist2, "#38bdf8", "θ₂(t)");

    // HUD
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,200,60);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,200,60);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`θ₁ = ${(state.current.t1*180/Math.PI).toFixed(1)}°`, 22, 34);
    ctx.fillText(`θ₂ = ${(state.current.t2*180/Math.PI).toFixed(1)}°`, 22, 50);
    ctx.fillText(`E_общ ≈ ${(0.5*(state.current.w1**2+state.current.w2**2)).toFixed(2)}`, 22, 66);
  }, [L,g,kc,damp,running]);

  return (
    <SimShell title="Связанные маятники" subtitle="Перекачка энергии через слабую связь"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="Длина L" value={L} min={0.5} max={3} step={0.05} unit=" м" onChange={setL}/>
        <Slider label="g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG}/>
        <Slider label="Связь k_c" value={kc} min={0} max={10} step={0.1} onChange={setKc}/>
        <Slider label="Затухание γ" value={damp} min={0} max={0.3} step={0.01} onChange={setDamp}/>
        <Slider label="θ₁(0)" value={theta1_0} min={-60} max={60} step={1} unit="°" onChange={setTheta1_0}/>
        <Slider label="θ₂(0)" value={theta2_0} min={-60} max={60} step={1} unit="°" onChange={setTheta2_0}/>
      </>}
      formulas={<>
        <div>θ̈₁ + (g/L)sin θ₁ + k_c(θ₁−θ₂) = 0</div>
        <div>θ̈₂ + (g/L)sin θ₂ + k_c(θ₂−θ₁) = 0</div>
      </>}
      description="Запустите только один маятник — увидите биения: энергия перетекает между маятниками через пружину связи."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}

function drawBob(ctx:CanvasRenderingContext2D, x:number, y:number, color:string){
  const rg = ctx.createRadialGradient(x,y,0,x,y,32);
  rg.addColorStop(0,`${color}99`); rg.addColorStop(1,"transparent");
  ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(x,y,32,0,7); ctx.fill();
  ctx.fillStyle=color; ctx.beginPath(); ctx.arc(x,y,12,0,7); ctx.fill();
}
function drawSpring(ctx:CanvasRenderingContext2D, x1:number,y1:number,x2:number,y2:number,coils:number,color:string){
  const dx=x2-x1, dy=y2-y1; const L=Math.hypot(dx,dy);
  const nx = -dy/L, ny = dx/L;
  ctx.strokeStyle=color; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.moveTo(x1,y1);
  for (let i=1;i<coils*2;i++){
    const t = i/(coils*2);
    const sx = x1 + dx*t + nx*(i%2===0? 6 : -6);
    const sy = y1 + dy*t + ny*(i%2===0? 6 : -6);
    ctx.lineTo(sx,sy);
  }
  ctx.lineTo(x2,y2); ctx.stroke();
}
function drawPlot(ctx:CanvasRenderingContext2D, x:number, y:number, w:number, h:number, data:number[], color:string, label:string){
  ctx.fillStyle="rgba(13,17,28,0.6)"; ctx.fillRect(x,y,w,h);
  ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(x,y,w,h);
  ctx.fillStyle=color; ctx.font="10px monospace"; ctx.fillText(label,x+8,y+14);
  ctx.strokeStyle="rgba(255,255,255,0.15)";
  ctx.beginPath(); ctx.moveTo(x,y+h/2); ctx.lineTo(x+w,y+h/2); ctx.stroke();
  ctx.strokeStyle=color; ctx.lineWidth=1.5; ctx.beginPath();
  const n = data.length;
  for (let i=0;i<n;i++){
    const xx = x + (i/Math.max(n-1,1))*w;
    const yy = y + h/2 - data[i]*h*0.4;
    if (i===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
  }
  ctx.stroke();
}
