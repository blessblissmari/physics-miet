import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function Collision() {
  const [m1, setM1] = useState(2);
  const [m2, setM2] = useState(1);
  const [v1, setV1] = useState(3);
  const [v2, setV2] = useState(-1);
  const [e, setE] = useState(1); // 1 elastic, 0 inelastic
  const [running, setRunning] = useState(true);
  const state = useRef({ x1: -3, x2: 3, v1: 3, v2: -1, collided: false });

  const reset = () => { state.current = { x1: -3, x2: 3, v1, v2, collided: false }; };

  const ref = useCanvas((ctx, w, h, dt) => {
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);

    // floor
    const floor = h*0.6;
    ctx.strokeStyle="#5eead4"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,floor); ctx.lineTo(w,floor); ctx.stroke();
    // grid
    ctx.strokeStyle="rgba(94,234,212,0.07)";
    for (let i=-10;i<=10;i++){
      const x = w/2 + i*60;
      ctx.beginPath(); ctx.moveTo(x,floor-200); ctx.lineTo(x,floor); ctx.stroke();
    }

    const scale = 60;
    const cx = w/2;

    if (running) {
      state.current.x1 += state.current.v1*dt;
      state.current.x2 += state.current.v2*dt;
      const r1 = Math.cbrt(m1)*0.5, r2 = Math.cbrt(m2)*0.5;
      if (!state.current.collided && state.current.x2 - state.current.x1 <= r1+r2) {
        // collision via coefficient of restitution
        const u1 = state.current.v1, u2 = state.current.v2;
        const p = m1*u1 + m2*u2;
        const vc = (m1*u1+m2*u2)/(m1+m2);
        // perfectly elastic: e=1, perfectly inelastic: e=0
        const nv1 = ( m1*u1 + m2*u2 + m2*e*(u2-u1) )/(m1+m2);
        const nv2 = ( m1*u1 + m2*u2 + m1*e*(u1-u2) )/(m1+m2);
        state.current.v1 = nv1; state.current.v2 = nv2;
        state.current.collided = true;
        void p; void vc;
      }
    }

    const draw = (x:number, m:number, color:string, label:string) => {
      const r = Math.cbrt(m)*0.5*scale;
      const px = cx + x*scale;
      const py = floor - r;
      const g2 = ctx.createRadialGradient(px-r*0.4, py-r*0.4, 2, px, py, r);
      g2.addColorStop(0,"#fff"); g2.addColorStop(1,color);
      ctx.fillStyle=g2; ctx.beginPath(); ctx.arc(px,py,r,0,7); ctx.fill();
      ctx.strokeStyle="rgba(0,0,0,0.4)"; ctx.stroke();
      ctx.fillStyle="#0a0d14"; ctx.font="bold 14px sans-serif"; ctx.textAlign="center";
      ctx.fillText(label, px, py+5); ctx.textAlign="start";
    };
    draw(state.current.x1, m1, "#5eead4", "1");
    draw(state.current.x2, m2, "#fbbf24", "2");

    // velocity arrows
    const vScale = 30;
    const r1 = Math.cbrt(m1)*0.5*scale, r2 = Math.cbrt(m2)*0.5*scale;
    arrow(ctx, cx+state.current.x1*scale, floor-r1-20, cx+state.current.x1*scale + state.current.v1*vScale, floor-r1-20, "#5eead4");
    arrow(ctx, cx+state.current.x2*scale, floor-r2-20, cx+state.current.x2*scale + state.current.v2*vScale, floor-r2-20, "#fbbf24");

    // HUD: momentum & KE
    const p = m1*state.current.v1 + m2*state.current.v2;
    const ke = 0.5*m1*state.current.v1**2 + 0.5*m2*state.current.v2**2;
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,260,84);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,260,84);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`v₁ = ${state.current.v1.toFixed(2)}, v₂ = ${state.current.v2.toFixed(2)}`, 22, 34);
    ctx.fillText(`p = m₁v₁+m₂v₂ = ${p.toFixed(2)} кг·м/с`, 22, 52);
    ctx.fillText(`E_к = ${ke.toFixed(2)} Дж`, 22, 70);
    ctx.fillStyle = e===1 ? "#5eead4" : e===0 ? "#fb7185" : "#fbbf24";
    ctx.fillText(`коэф. упругости e = ${e.toFixed(2)}`, 22, 88);
  }, [m1, m2, e, running]);

  return (
    <SimShell title="Столкновение двух тел" subtitle="Закон сохранения импульса · коэф. упругости"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="m₁" value={m1} min={0.2} max={8} step={0.1} unit=" кг" onChange={setM1}/>
        <Slider label="m₂" value={m2} min={0.2} max={8} step={0.1} unit=" кг" onChange={setM2}/>
        <Slider label="v₁(0)" value={v1} min={-5} max={5} step={0.1} unit=" м/с" onChange={v=>{setV1(v); state.current.v1=v;}}/>
        <Slider label="v₂(0)" value={v2} min={-5} max={5} step={0.1} unit=" м/с" onChange={v=>{setV2(v); state.current.v2=v;}}/>
        <Slider label="Упругость e" value={e} min={0} max={1} step={0.05} onChange={setE}/>
      </>}
      formulas={<>
        <div>p = m₁v₁ + m₂v₂ = const</div>
        <div>v₂' − v₁' = −e(v₂ − v₁)</div>
        <div>e=1: упругое · e=0: слипание</div>
      </>}
      description="Импульс сохраняется всегда. Энергия — только при e=1. Меняйте массы и e — увидите все режимы."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}

function arrow(ctx:CanvasRenderingContext2D, x1:number,y1:number,x2:number,y2:number,color:string){
  if (Math.abs(x2-x1)<2) return;
  ctx.strokeStyle=color; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  const a=Math.atan2(y2-y1,x2-x1);
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(x2,y2);
  ctx.lineTo(x2-7*Math.cos(a-0.4), y2-7*Math.sin(a-0.4));
  ctx.lineTo(x2-7*Math.cos(a+0.4), y2-7*Math.sin(a+0.4));
  ctx.closePath(); ctx.fill();
}
