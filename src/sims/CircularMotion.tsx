import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function CircularMotion() {
  const [R, setR] = useState(2);
  const [omega, setOmega] = useState(2);
  const [m, setM] = useState(1);
  const [released, setReleased] = useState(false);
  const [showVecs, setShowVecs] = useState(true);
  const state = useRef({ theta: 0, x: 0, y: 0, vx: 0, vy: 0, trail: [] as {x:number;y:number}[] });

  const reset = () => { state.current = { theta: 0, x: 0, y: 0, vx: 0, vy: 0, trail: [] }; setReleased(false); };

  const ref = useCanvas((ctx, w, h, dt) => {
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);
    // grid
    ctx.strokeStyle="rgba(94,234,212,0.05)";
    for (let i=0;i<w;i+=40){ ctx.beginPath(); ctx.moveTo(i,0); ctx.lineTo(i,h); ctx.stroke(); }
    for (let j=0;j<h;j+=40){ ctx.beginPath(); ctx.moveTo(0,j); ctx.lineTo(w,j); ctx.stroke(); }

    const cx = w/2, cy = h/2;
    const scale = Math.min(w,h)*0.32 / R;

    if (!released) {
      state.current.theta += omega*dt;
      state.current.x = R*Math.cos(state.current.theta);
      state.current.y = R*Math.sin(state.current.theta);
      state.current.vx = -R*omega*Math.sin(state.current.theta);
      state.current.vy = R*omega*Math.cos(state.current.theta);
    } else {
      state.current.x += state.current.vx*dt;
      state.current.y += state.current.vy*dt;
    }

    // circle path
    ctx.strokeStyle="rgba(94,234,212,0.4)"; ctx.setLineDash([4,4]); ctx.lineWidth=1;
    ctx.beginPath(); ctx.arc(cx,cy,R*scale,0,7); ctx.stroke(); ctx.setLineDash([]);
    // center
    ctx.fillStyle="#5eead4"; ctx.beginPath(); ctx.arc(cx,cy,4,0,7); ctx.fill();

    state.current.trail.push({x:state.current.x, y:state.current.y});
    if (state.current.trail.length > 150) state.current.trail.shift();
    // trail
    ctx.beginPath();
    for (let i=0;i<state.current.trail.length;i++){
      const p = state.current.trail[i];
      const px = cx + p.x*scale, py = cy + p.y*scale;
      ctx.strokeStyle = `rgba(251,191,36,${i/state.current.trail.length*0.5})`;
      if (i===0) ctx.moveTo(px,py);
      else { ctx.lineTo(px,py); ctx.stroke(); ctx.beginPath(); ctx.moveTo(px,py); }
    }

    const bx = cx + state.current.x*scale, by = cy + state.current.y*scale;
    // rope / radius (only when not released)
    if (!released) {
      ctx.strokeStyle="#5eead4"; ctx.lineWidth=2;
      ctx.beginPath(); ctx.moveTo(cx,cy); ctx.lineTo(bx,by); ctx.stroke();
    }

    // vectors
    if (showVecs) {
      const vS = 20;
      // velocity (tangent)
      arrow(ctx, bx, by, bx + state.current.vx*vS, by + state.current.vy*vS, "#5eead4", "v");
      // centripetal acceleration (toward center) only when on rope
      if (!released) {
        const ax = -omega*omega*state.current.x*scale*0.04;
        const ay = -omega*omega*state.current.y*scale*0.04;
        arrow(ctx, bx, by, bx + ax*8, by + ay*8, "#fb7185", "aц");
      }
    }

    // ball
    const rg = ctx.createRadialGradient(bx,by,0,bx,by,28);
    rg.addColorStop(0,"rgba(251,191,36,0.6)"); rg.addColorStop(1,"transparent");
    ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(bx,by,28,0,7); ctx.fill();
    const g2 = ctx.createRadialGradient(bx-4,by-4,1,bx,by,12);
    g2.addColorStop(0,"#fde68a"); g2.addColorStop(1,"#f59e0b");
    ctx.fillStyle=g2; ctx.beginPath(); ctx.arc(bx,by,12,0,7); ctx.fill();

    // HUD
    const v = Math.hypot(state.current.vx, state.current.vy);
    const aC = omega*omega*R;
    const Fc = m*aC;
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,240,80);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,240,80);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`v = ωR = ${v.toFixed(2)} м/с`, 22, 34);
    ctx.fillText(`aц = ω²R = ${aC.toFixed(2)} м/с²`, 22, 52);
    ctx.fillText(`Fц = maц = ${Fc.toFixed(2)} Н`, 22, 70);
    ctx.fillStyle = released ? "#fb7185" : "#5eead4";
    ctx.fillText(released ? "верёвка лопнула → инерция" : "связь натянута", 22, 88);
  }, [R, omega, m, released, showVecs]);

  return (
    <SimShell title="Движение по окружности" subtitle="Центростремительная сила и инерция"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setReleased(r=>!r)}>{released?"Натянуть":"Отпустить"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="Радиус R" value={R} min={0.5} max={4} step={0.1} unit=" м" onChange={setR}/>
        <Slider label="Угловая скорость ω" value={omega} min={0.2} max={6} step={0.1} unit=" рад/с" onChange={setOmega}/>
        <Slider label="Масса m" value={m} min={0.1} max={5} step={0.1} unit=" кг" onChange={setM}/>
        <Toggle label="Векторы v, aц" value={showVecs} onChange={setShowVecs}/>
      </>}
      formulas={<>
        <div>aц = ω²R = v²/R</div>
        <div>Fц = maц</div>
      </>}
      description="Отпусти верёвку — увидишь: тело летит по касательной, а не по радиусу. Центростремительной силы больше нет."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}

function arrow(ctx:CanvasRenderingContext2D, x1:number,y1:number,x2:number,y2:number,color:string,label:string){
  ctx.strokeStyle=color; ctx.lineWidth=2;
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  const a=Math.atan2(y2-y1,x2-x1);
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.moveTo(x2,y2);
  ctx.lineTo(x2-8*Math.cos(a-0.4), y2-8*Math.sin(a-0.4));
  ctx.lineTo(x2-8*Math.cos(a+0.4), y2-8*Math.sin(a+0.4));
  ctx.closePath(); ctx.fill();
  ctx.font="11px monospace";
  ctx.fillText(label, x2+6, y2+4);
}
