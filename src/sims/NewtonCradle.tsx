import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function NewtonCradle() {
  const [N, setN] = useState(5);
  const [pulled, setPulled] = useState(1);
  const [angle0, setAngle0] = useState(45);
  const [damp, setDamp] = useState(0.005);
  const [g, setG] = useState(9.81);
  const [running, setRunning] = useState(true);
  const balls = useRef<{theta:number; omega:number}[]>([]);
  const initialized = useRef(false);

  const init = () => {
    balls.current = Array.from({length: N}, (_,i) => ({
      theta: i < pulled ? -angle0*Math.PI/180 : 0, omega: 0,
    }));
    initialized.current = true;
  };
  if (!initialized.current) init();

  const reset = () => { init(); };

  const ref = useCanvas((ctx, w, h, dt) => {
    if (balls.current.length !== N) init();
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);

    const L = 1.2;
    const cy = h*0.15;
    const r = 22;
    const spacing = r*2 + 2;
    const totalW = (N-1)*spacing;
    const x0 = w/2 - totalW/2;

    if (running) {
      const sub = 12;
      for (let it=0; it<sub; it++){
        const ddt = dt/sub;
        // step each ball as pendulum
        for (const b of balls.current) {
          const a = -(g/L)*Math.sin(b.theta) - damp*b.omega;
          b.omega += a*ddt;
          b.theta += b.omega*ddt;
        }
        // collisions between neighbors (Newton's cradle: 1:1 swap of velocities when touching with closing relative velocity)
        for (let i=0;i<N-1;i++){
          const b1 = balls.current[i], b2 = balls.current[i+1];
          // positions along x at bottom of arc
          const x1 = x0 + i*spacing + Math.sin(b1.theta)*L*200;
          const x2 = x0 + (i+1)*spacing + Math.sin(b2.theta)*L*200;
          const gap = x2 - x1;
          const v1 = b1.omega*L*200*Math.cos(b1.theta);
          const v2 = b2.omega*L*200*Math.cos(b2.theta);
          if (gap < r*2 && v1 > v2) {
            // exchange omegas (equal mass elastic)
            const tmp = b1.omega; b1.omega = b2.omega; b2.omega = tmp;
            // separate
            const overlap = (r*2 - gap)/2;
            b1.theta -= overlap/(L*200);
            b2.theta += overlap/(L*200);
          }
        }
      }
    }

    // ceiling beam
    ctx.fillStyle="#2a3142"; ctx.strokeStyle="#5eead4";
    ctx.fillRect(x0-30, cy-12, totalW+60, 10);
    ctx.strokeRect(x0-30, cy-12, totalW+60, 10);

    // strings + balls
    for (let i=0;i<N;i++){
      const b = balls.current[i];
      const ax = x0 + i*spacing;
      const bx = ax + Math.sin(b.theta)*L*200;
      const by = cy + Math.cos(b.theta)*L*200;
      // V-strings
      ctx.strokeStyle="#5eead4"; ctx.lineWidth=1;
      ctx.beginPath(); ctx.moveTo(ax-10, cy); ctx.lineTo(bx,by); ctx.moveTo(ax+10, cy); ctx.lineTo(bx,by); ctx.stroke();
      // ball with chrome
      const grd = ctx.createRadialGradient(bx-r*0.4, by-r*0.4, 2, bx, by, r);
      grd.addColorStop(0,"#fff"); grd.addColorStop(0.4,"#cbd5e1"); grd.addColorStop(1,"#475569");
      ctx.fillStyle=grd; ctx.beginPath(); ctx.arc(bx,by,r,0,7); ctx.fill();
      ctx.strokeStyle="rgba(0,0,0,0.5)"; ctx.stroke();
      // highlight
      ctx.fillStyle="rgba(255,255,255,0.6)"; ctx.beginPath(); ctx.arc(bx-r*0.4, by-r*0.5, r*0.2, 0, 7); ctx.fill();
    }

    // HUD
    const totalE = balls.current.reduce((s,b)=> s + 0.5*L*L*b.omega**2 + g*L*(1-Math.cos(b.theta)), 0);
    const totalP = balls.current.reduce((s,b)=> s + b.omega*L*Math.cos(b.theta), 0);
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,220,60);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,220,60);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`E_общ ≈ ${totalE.toFixed(3)} Дж/кг`, 22, 34);
    ctx.fillText(`p_общ ≈ ${totalP.toFixed(3)}`, 22, 52);
    ctx.fillText(`шары: ${N}, отведено: ${pulled}`, 22, 70);
  }, [N, pulled, g, damp, running]);

  return (
    <SimShell title="Маятник Ньютона" subtitle="Сохранение импульса и энергии в цепочке"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="Число шаров N" value={N} min={3} max={9} step={1} onChange={v=>{setN(Math.round(v));}}/>
        <Slider label="Отвести шаров" value={pulled} min={1} max={Math.max(1,N-1)} step={1} onChange={v=>setPulled(Math.round(v))}/>
        <Slider label="Угол отвода" value={angle0} min={5} max={60} step={1} unit="°" onChange={setAngle0}/>
        <Slider label="Затухание γ" value={damp} min={0} max={0.05} step={0.001} onChange={setDamp}/>
        <Slider label="g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG}/>
      </>}
      formulas={<>
        <div>Σpᵢ = const · ΣEᵢ ≈ const</div>
        <div>при равных массах столкновение ⇔ обмен скоростями</div>
      </>}
      description="Отведи 1 шар — улетит 1. Отведи 2 — улетят 2. Так работают сразу два закона сохранения."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
