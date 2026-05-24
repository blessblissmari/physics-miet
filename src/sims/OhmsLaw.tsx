import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function OhmsLaw() {
  const [U, setU] = useState(12);
  const [R, setR] = useState(4);
  const [running, setRunning] = useState(true);
  const electrons = useRef<{p:number}[]>(Array.from({length: 40}, (_,i)=>({p: i/40})));

  const I = U/R;
  const P = U*I;

  const ref = useCanvas((ctx, w, h, dt) => {
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);

    // circuit rectangle path
    const pad = 80;
    const x1 = pad, x2 = w-pad;
    const y1 = pad, y2 = h-pad;

    // wire
    ctx.strokeStyle="#5eead4"; ctx.lineWidth=4;
    ctx.beginPath();
    ctx.moveTo(x1,y1); ctx.lineTo(x2,y1); ctx.lineTo(x2,y2); ctx.lineTo(x1,y2); ctx.closePath();
    ctx.stroke();

    // battery on left side
    const by = (y1+y2)/2;
    ctx.fillStyle="#06080e"; ctx.fillRect(x1-14,by-30,28,60);
    ctx.strokeStyle="#5eead4"; ctx.strokeRect(x1-14,by-30,28,60);
    ctx.fillStyle="#fbbf24"; ctx.fillRect(x1-10,by-26,20,12);
    ctx.fillStyle="#5eead4"; ctx.font="bold 14px monospace"; ctx.textAlign="center";
    ctx.fillText("+", x1, by-16);
    ctx.fillStyle="#fb7185"; ctx.fillText("−", x1, by+30);
    ctx.fillStyle="#fff"; ctx.font="11px monospace";
    ctx.fillText(`${U.toFixed(1)} В`, x1, by+50);
    ctx.textAlign="start";

    // resistor on right
    const rx = x2;
    ctx.fillStyle="#06080e"; ctx.fillRect(rx-15, by-40, 30, 80);
    ctx.strokeStyle="#fb7185"; ctx.lineWidth=2;
    ctx.beginPath();
    let zx = rx-12, zy = by-40;
    ctx.moveTo(zx,zy);
    for (let i=0;i<8;i++){
      zy += 10;
      zx = rx + (i%2===0 ? 12 : -12);
      ctx.lineTo(zx,zy);
    }
    ctx.lineTo(rx, by+40);
    ctx.stroke();
    ctx.fillStyle="#fb7185"; ctx.font="11px monospace"; ctx.textAlign="center";
    ctx.fillText(`${R.toFixed(1)} Ω`, rx, by+58);
    ctx.textAlign="start";

    // ammeter on top
    const ax = (x1+x2)/2, ay = y1;
    ctx.fillStyle="#06080e"; ctx.beginPath(); ctx.arc(ax,ay,22,0,7); ctx.fill();
    ctx.strokeStyle="#5eead4"; ctx.stroke();
    ctx.fillStyle="#fbbf24"; ctx.font="bold 11px monospace"; ctx.textAlign="center";
    ctx.fillText("A", ax, ay+4);
    ctx.fillStyle="#fff"; ctx.font="10px monospace";
    ctx.fillText(`${I.toFixed(2)} А`, ax, ay-30); ctx.textAlign="start";

    // electrons travel along loop
    const speed = Math.min(I*0.05, 1);
    if (running) {
      for (const e of electrons.current) {
        e.p = (e.p + speed*dt*0.6) % 1;
      }
    }

    // perimeter path point
    const perim = (x2-x1)*2 + (y2-y1)*2;
    const pos = (p:number) => {
      let d = p*perim;
      if (d < x2-x1) return {x: x1+d, y: y1};
      d -= (x2-x1);
      if (d < y2-y1) return {x: x2, y: y1+d};
      d -= (y2-y1);
      if (d < x2-x1) return {x: x2-d, y: y2};
      d -= (x2-x1);
      return {x: x1, y: y2-d};
    };
    for (const e of electrons.current){
      const p = pos(e.p);
      const rg = ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,8);
      rg.addColorStop(0,"rgba(94,234,212,1)"); rg.addColorStop(1,"transparent");
      ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(p.x,p.y,8,0,7); ctx.fill();
      ctx.fillStyle="#fff"; ctx.beginPath(); ctx.arc(p.x,p.y,2,0,7); ctx.fill();
    }

    // resistor glow scales with power
    const glow = Math.min(P/40, 1);
    if (glow > 0.05) {
      const rg = ctx.createRadialGradient(rx,by,0,rx,by,80);
      rg.addColorStop(0,`rgba(251,113,133,${glow*0.6})`);
      rg.addColorStop(1,"transparent");
      ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(rx,by,80,0,7); ctx.fill();
    }

    // HUD
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,240,80);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,240,80);
    ctx.fillStyle="#5eead4"; ctx.font="12px monospace";
    ctx.fillText(`I = U/R = ${I.toFixed(2)} А`, 22, 36);
    ctx.fillStyle="#fbbf24";
    ctx.fillText(`P = UI = ${P.toFixed(2)} Вт`, 22, 54);
    ctx.fillStyle="#fb7185";
    ctx.fillText(`Q = I²R (тепло на R)`, 22, 72);
    ctx.fillStyle="rgba(94,234,212,0.5)"; ctx.font="10px monospace";
    ctx.fillText(`напряжение растёт → ток растёт`, 22, 92);
  }, [U, R, running]);

  return (
    <SimShell title="Закон Ома" subtitle="I = U/R · поток электронов по цепи"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
        </div>
        <Slider label="Напряжение U" value={U} min={0.5} max={30} step={0.1} unit=" В" onChange={setU}/>
        <Slider label="Сопротивление R" value={R} min={0.5} max={30} step={0.1} unit=" Ω" onChange={setR}/>
      </>}
      formulas={<>
        <div>I = U / R</div>
        <div>P = U · I = I² · R</div>
      </>}
      description="Увеличь U — электроны побегут быстрее. Увеличь R — поток замедлится, резистор нагреется (свечение)."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
