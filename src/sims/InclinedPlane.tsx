import { useRef, useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function InclinedPlane() {
  const [angle, setAngle] = useState(25);
  const [mu, setMu] = useState(0.2);
  const [m, setM] = useState(2);
  const [g, setG] = useState(9.81);
  const [showVectors, setShowVectors] = useState(true);
  const [running, setRunning] = useState(true);
  const state = useRef({ s: 0, v: 0 });
  const reset = () => { state.current = { s: 0, v: 0 }; };

  const ref = useCanvas((ctx, w, h, dt) => {
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);

    const a = angle*Math.PI/180;
    // Coordinates: box base at top-left of incline, sliding down
    const baseX = w*0.15, baseY = h*0.78;
    const L = Math.min(w*0.7, (h-100)/Math.sin(a||0.01));
    const topX = baseX + L*Math.cos(a), topY = baseY - L*Math.sin(a);

    // ground
    ctx.strokeStyle="#5eead4"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,baseY); ctx.lineTo(w,baseY); ctx.stroke();

    // incline triangle
    const grd = ctx.createLinearGradient(baseX,topY,topX,baseY);
    grd.addColorStop(0,"#1a2538"); grd.addColorStop(1,"#0d1828");
    ctx.fillStyle=grd;
    ctx.beginPath();
    ctx.moveTo(baseX,baseY); ctx.lineTo(topX,baseY); ctx.lineTo(baseX,topY); ctx.closePath();
    // hypotenuse from (baseX,topY) to (topX,baseY)
    // Actually: incline goes from (baseX,baseY) up to (topX, topY? no) — let me reorient.
    // We want a right triangle: horizontal base, vertical on left, hypotenuse from top-left to bottom-right.
    ctx.fillStyle=grd; ctx.beginPath();
    ctx.moveTo(baseX, baseY);  // bottom-left
    ctx.lineTo(baseX, baseY - L*Math.sin(a)); // top-left
    ctx.lineTo(baseX + L*Math.cos(a), baseY); // bottom-right
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle="#5eead4"; ctx.lineWidth=2; ctx.stroke();

    // angle arc
    ctx.strokeStyle="#fbbf24"; ctx.lineWidth=1;
    ctx.beginPath(); ctx.arc(baseX+L*Math.cos(a), baseY, 40, Math.PI - a, Math.PI); ctx.stroke();
    ctx.fillStyle="#fbbf24"; ctx.font="12px monospace";
    ctx.fillText(`α=${angle.toFixed(0)}°`, baseX+L*Math.cos(a)-72, baseY-8);

    // physics step
    const gPar = g*Math.sin(a);
    const N = m*g*Math.cos(a);
    const fricMax = mu*N;
    let acc = gPar;
    if (state.current.v === 0 && gPar*m <= fricMax) acc = 0;
    else acc = gPar - Math.sign(state.current.v || 1)*mu*g*Math.cos(a);

    if (running) {
      state.current.v += acc*dt;
      state.current.s += state.current.v*dt;
      if (state.current.s >= L-30) { state.current.s = L-30; state.current.v = 0; }
      if (state.current.s < 0) { state.current.s = 0; if (state.current.v<0) state.current.v=0; }
    }

    // box position along incline (from top-left going down-right)
    const topLX = baseX, topLY = baseY - L*Math.sin(a);
    const bx = topLX + state.current.s*Math.cos(a);
    const by = topLY + state.current.s*Math.sin(a);

    // box (rotated)
    ctx.save();
    ctx.translate(bx, by); ctx.rotate(a);
    const bw=44, bh=32;
    const bg = ctx.createLinearGradient(0,-bh,0,0);
    bg.addColorStop(0,"#a7f3d0"); bg.addColorStop(1,"#0d9488");
    ctx.fillStyle=bg; ctx.fillRect(-bw/2,-bh,bw,bh);
    ctx.strokeStyle="#5eead4"; ctx.strokeRect(-bw/2,-bh,bw,bh);
    ctx.fillStyle="rgba(255,255,255,0.2)"; ctx.fillRect(-bw/2+4,-bh+4, 8, 8);
    ctx.restore();

    if (showVectors) {
      const sc = 8;
      // gravity (down)
      drawArrow(ctx, bx, by-bh/2*Math.cos(a), bx, by-bh/2*Math.cos(a) + m*g*sc, "#fb7185", "mg");
      // normal
      const nx = Math.sin(a), ny = -Math.cos(a);
      drawArrow(ctx, bx, by, bx + nx*N*sc, by + ny*N*sc, "#5eead4", "N");
      // friction (opposing motion along incline)
      const fx = Math.cos(a), fy = Math.sin(a);
      const dir = state.current.v >= 0 ? -1 : 1;
      const fric = Math.min(fricMax, Math.abs(gPar*m));
      drawArrow(ctx, bx, by, bx + fx*dir*fric*sc, by + fy*dir*fric*sc, "#fbbf24", "Fтр");
    }

    // HUD
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,220,96);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,220,96);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`mg = ${(m*g).toFixed(2)} Н`, 22, 34);
    ctx.fillText(`N = mg·cosα = ${N.toFixed(2)} Н`, 22, 50);
    ctx.fillText(`Fтр_max = μN = ${fricMax.toFixed(2)} Н`, 22, 66);
    ctx.fillText(`mg·sinα = ${(m*gPar).toFixed(2)} Н`, 22, 82);
    ctx.fillText(`a = ${acc.toFixed(2)} м/с², v = ${state.current.v.toFixed(2)} м/с`, 22, 98);

  }, [angle, mu, m, g, running, showVectors]);

  return (
    <SimShell title="Наклонная плоскость" subtitle="Тяжесть, нормаль, трение — честный баланс сил"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="Угол α" value={angle} min={0} max={70} step={1} unit="°" onChange={setAngle}/>
        <Slider label="Коэф. трения μ" value={mu} min={0} max={1} step={0.01} onChange={setMu}/>
        <Slider label="Масса m" value={m} min={0.1} max={10} step={0.1} unit=" кг" onChange={setM}/>
        <Slider label="g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG}/>
        <Toggle label="Векторы сил" value={showVectors} onChange={setShowVectors}/>
      </>}
      formulas={<>
        <div>F_∥ = mg·sin α</div>
        <div>N = mg·cos α</div>
        <div>F_тр ≤ μN</div>
        <div>a = g(sin α − μ cos α)</div>
      </>}
      description="Если tan α &lt; μ — тело не сдвинется. Иначе ускорение растёт с углом."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}

function drawArrow(ctx:CanvasRenderingContext2D, x1:number,y1:number,x2:number,y2:number,color:string,label:string){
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
