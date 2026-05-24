import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function Interference() {
  const [d, setD] = useState(120);
  const [lambda, setLambda] = useState(60);
  const [running, setRunning] = useState(true);
  const [showNodes, setShowNodes] = useState(true);
  const time = useRef(0);

  const ref = useCanvas((ctx, w, h, dt) => {
    if (running) time.current += dt;
    const t = time.current;
    const s1 = { x: w/2 - d/2, y: h/2 };
    const s2 = { x: w/2 + d/2, y: h/2 };
    const k = 2*Math.PI/lambda;
    const omega = 6;

    // wave field via imageData
    const id = ctx.createImageData(w,h);
    const buf = id.data;
    for (let y=0; y<h; y+=2){
      for (let x=0; x<w; x+=2){
        const r1 = Math.hypot(x-s1.x, y-s1.y) + 1;
        const r2 = Math.hypot(x-s2.x, y-s2.y) + 1;
        const a1 = Math.cos(k*r1 - omega*t)/Math.sqrt(r1)*8;
        const a2 = Math.cos(k*r2 - omega*t)/Math.sqrt(r2)*8;
        const amp = (a1 + a2) * 0.5;
        const v = Math.max(-1, Math.min(1, amp));
        const r = v > 0 ? 255*v : 0;
        const b = v < 0 ? -255*v*0.7 : 0;
        const g_ = Math.abs(v)*180;
        for (let dy=0; dy<2; dy++) for (let dx=0; dx<2; dx++){
          const i = ((y+dy)*w + (x+dx))*4;
          buf[i] = r*0.5;
          buf[i+1] = g_;
          buf[i+2] = 80 + b;
          buf[i+3] = 200;
        }
      }
    }
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);
    ctx.putImageData(id, 0, 0);

    // nodal lines (where r2-r1 = (n+0.5)λ → destructive)
    if (showNodes) {
      ctx.strokeStyle="rgba(255,255,255,0.4)"; ctx.lineWidth=1; ctx.setLineDash([3,3]);
      for (let n=-5; n<=5; n++){
        const path = nodalPath(s1, s2, (n+0.5)*lambda, w, h);
        if (path.length<2) continue;
        ctx.beginPath();
        for (let i=0;i<path.length;i++){
          if (i===0) ctx.moveTo(path[i].x, path[i].y);
          else ctx.lineTo(path[i].x, path[i].y);
        }
        ctx.stroke();
      }
      ctx.setLineDash([]);
    }

    // sources
    for (const s of [s1, s2]) {
      const rg = ctx.createRadialGradient(s.x, s.y, 0, s.x, s.y, 18);
      rg.addColorStop(0,"#fff"); rg.addColorStop(1,"transparent");
      ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(s.x,s.y,18,0,7); ctx.fill();
      ctx.fillStyle="#fbbf24"; ctx.beginPath(); ctx.arc(s.x,s.y,5,0,7); ctx.fill();
    }

    // HUD
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,240,68);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,240,68);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`d = ${d} px, λ = ${lambda} px`, 22, 34);
    ctx.fillText(`max: r₂−r₁ = nλ`, 22, 52);
    ctx.fillText(`min: r₂−r₁ = (n+½)λ`, 22, 70);
  }, [d, lambda, running, showNodes]);

  return (
    <SimShell title="Интерференция двух волн" subtitle="Сферические волны от двух когерентных источников"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
        </div>
        <Slider label="Расстояние между источниками d" value={d} min={20} max={300} step={2} unit=" px" onChange={setD}/>
        <Slider label="Длина волны λ" value={lambda} min={20} max={120} step={1} unit=" px" onChange={setLambda}/>
        <Toggle label="Узловые линии" value={showNodes} onChange={setShowNodes}/>
      </>}
      formulas={<>
        <div>конструктив: Δ = nλ</div>
        <div>деструктив: Δ = (n+½)λ</div>
      </>}
      description="Яркие полосы — где волны складываются в фазе. Тёмные — в противофазе. Расстояние между ними зависит от λ и d."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}

function nodalPath(s1:{x:number;y:number}, s2:{x:number;y:number}, delta:number, w:number, h:number){
  const pts:{x:number;y:number}[] = [];
  for (let y=0; y<h; y+=4){
    let lastSign = 0, lastX = 0;
    for (let x=0; x<w; x+=4){
      const f = Math.hypot(x-s2.x,y-s2.y) - Math.hypot(x-s1.x,y-s1.y) - delta;
      const sgn = Math.sign(f);
      if (lastSign !== 0 && sgn !== lastSign) pts.push({x:(x+lastX)/2, y});
      lastSign = sgn; lastX = x;
    }
  }
  pts.sort((a,b)=>a.y-b.y);
  return pts;
}
