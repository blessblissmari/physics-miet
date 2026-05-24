import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function Buoyancy() {
  const [rhoObj, setRhoObj] = useState(700);
  const [rhoLiq, setRhoLiq] = useState(1000);
  const [V, setV] = useState(0.001);
  const [g, setG] = useState(9.81);
  const [running, setRunning] = useState(true);
  const state = useRef({ y: 0.5, vy: 0 });
  const reset = () => { state.current = { y: 0.5, vy: 0 }; };

  const ref = useCanvas((ctx, w, h, dt, t) => {
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);

    const tankX = w*0.15, tankY = h*0.1, tankW = w*0.7, tankH = h*0.75;
    const waterTop = tankY + tankH*0.2;

    // water
    const grd = ctx.createLinearGradient(0,waterTop,0,tankY+tankH);
    grd.addColorStop(0, `rgba(56,189,248,${0.3 + rhoLiq/3000})`);
    grd.addColorStop(1, `rgba(14,116,144,${0.5 + rhoLiq/3000})`);
    ctx.fillStyle=grd;
    ctx.fillRect(tankX, waterTop, tankW, tankY+tankH-waterTop);
    // wave surface
    ctx.strokeStyle="rgba(94,234,212,0.5)"; ctx.lineWidth=1.5;
    ctx.beginPath();
    for (let x=tankX; x<=tankX+tankW; x+=4){
      const y = waterTop + Math.sin((x+t*40)/30)*2;
      if (x===tankX) ctx.moveTo(x,y); else ctx.lineTo(x,y);
    }
    ctx.stroke();
    // tank outline
    ctx.strokeStyle="#5eead4"; ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(tankX, tankY); ctx.lineTo(tankX, tankY+tankH);
    ctx.lineTo(tankX+tankW, tankY+tankH); ctx.lineTo(tankX+tankW, tankY);
    ctx.stroke();

    // object — cube. position y in normalized [-, +] meters scaled
    const cubeSide = Math.cbrt(V)*1000; // V in m^3, side in mm; scale to px
    const sidePx = Math.min(80, cubeSide*1.2);
    const m = rhoObj*V;
    const cx = w/2;
    // y: object center vertical in meters from water surface (positive up)
    const scale = (tankY+tankH - waterTop)/0.5; // map 0..0.5 m to tank water depth
    const cy = waterTop - state.current.y*scale;

    // physics
    if (running) {
      // submerged volume
      const halfH = sidePx/2/scale;
      const surfaceLocal = 0; // water surface y=0
      const bot = state.current.y - halfH;
      const top = state.current.y + halfH;
      let submergedFrac = 0;
      if (top <= surfaceLocal) submergedFrac = 1; // fully under
      else if (bot >= surfaceLocal) submergedFrac = 0; // fully above
      else submergedFrac = (surfaceLocal - bot) / (2*halfH);
      const Vsub = V*submergedFrac;
      const Fb = rhoLiq*Vsub*g;
      const Fg = m*g;
      const drag = rhoLiq*0.5*Math.abs(state.current.vy)*state.current.vy*0.02;
      const a = (Fb - Fg - drag)/m;
      state.current.vy += a*dt;
      state.current.y += state.current.vy*dt;
    }

    // cube with shading
    const cg = ctx.createLinearGradient(cx-sidePx/2, cy-sidePx/2, cx+sidePx/2, cy+sidePx/2);
    cg.addColorStop(0,"#fbbf24"); cg.addColorStop(1,"#b45309");
    ctx.fillStyle=cg;
    ctx.fillRect(cx-sidePx/2, cy-sidePx/2, sidePx, sidePx);
    ctx.strokeStyle="rgba(0,0,0,0.4)"; ctx.lineWidth=2;
    ctx.strokeRect(cx-sidePx/2, cy-sidePx/2, sidePx, sidePx);
    // label
    ctx.fillStyle="#0a0d14"; ctx.font="bold 11px monospace"; ctx.textAlign="center";
    ctx.fillText(`${m.toFixed(2)} кг`, cx, cy+4);
    ctx.textAlign="start";

    // force arrows
    const Fb = rhoLiq*V*Math.max(0, Math.min(1, (waterTop+sidePx/2 - cy)/sidePx))*g;
    const Fg = rhoObj*V*g;
    const sc = 30/Math.max(Fg,1);
    arrow(ctx, cx-30, cy, cx-30, cy + Fg*sc, "#fb7185", `mg=${Fg.toFixed(2)}Н`);
    arrow(ctx, cx+30, cy, cx+30, cy - Fb*sc, "#5eead4", `F_A=${Fb.toFixed(2)}Н`);

    // HUD
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,260,84);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,260,84);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`ρ_тела = ${rhoObj} кг/м³`, 22, 34);
    ctx.fillText(`ρ_жидк = ${rhoLiq} кг/м³`, 22, 52);
    ctx.fillStyle = rhoObj < rhoLiq ? "#5eead4" : "#fb7185";
    ctx.fillText(rhoObj < rhoLiq ? "плавает" : rhoObj===rhoLiq ? "зависает" : "тонет", 22, 70);
    ctx.fillStyle="#fbbf24";
    ctx.fillText(`F_A = ρж·V·g, mg = ρт·V·g`, 22, 88);
  }, [rhoObj, rhoLiq, V, g, running]);

  return (
    <SimShell title="Выталкивающая сила" subtitle="Закон Архимеда"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="Плотность тела ρ_т" value={rhoObj} min={100} max={3000} step={10} unit=" кг/м³" onChange={setRhoObj}/>
        <Slider label="Плотность жидкости ρ_ж" value={rhoLiq} min={500} max={2000} step={10} unit=" кг/м³" onChange={setRhoLiq}/>
        <Slider label="Объём V" value={V*1000} min={0.1} max={3} step={0.05} unit=" л" onChange={v=>setV(v/1000)}/>
        <Slider label="g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG}/>
      </>}
      formulas={<>
        <div>F_A = ρ_ж · V_погр · g</div>
        <div>ρ_т &lt; ρ_ж: всплывает</div>
        <div>ρ_т &gt; ρ_ж: тонет</div>
      </>}
      description="Дерево (700) плавает в воде. Лёд (917) — тоже, но почти весь под водой. Свинец (11000) — тонет всегда."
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
  ctx.font="10px monospace"; ctx.fillText(label, x2+6, y2+4);
}
