import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

type Wave = { x:number; y:number; t:number };

export default function Doppler() {
  const [c, setC] = useState(200);
  const [vs, setVs] = useState(120);
  const [f, setF] = useState(2);
  const [running, setRunning] = useState(true);
  const state = useRef({ sx: 100, time: 0, waves: [] as Wave[], lastEmit: -10 });

  const reset = () => { state.current = { sx: 100, time: 0, waves: [], lastEmit: -10 }; };

  const ref = useCanvas((ctx, w, h, dt) => {
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);

    if (running) {
      state.current.time += dt;
      // move source
      state.current.sx += vs*dt;
      if (state.current.sx > w + 50) state.current.sx = -50;
      // emit waves at frequency f
      if (state.current.time - state.current.lastEmit >= 1/f) {
        state.current.waves.push({ x: state.current.sx, y: h/2, t: state.current.time });
        state.current.lastEmit = state.current.time;
      }
      // remove old
      state.current.waves = state.current.waves.filter(wv => (state.current.time - wv.t)*c < Math.hypot(w,h));
    }

    // waves
    for (const wv of state.current.waves) {
      const r = (state.current.time - wv.t)*c;
      const alpha = Math.max(0, 1 - r/Math.hypot(w,h));
      ctx.strokeStyle = `rgba(94,234,212,${alpha*0.7})`;
      ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(wv.x, wv.y, r, 0, 7); ctx.stroke();
    }

    // observers
    const obsL = { x: 80, y: h/2 };
    const obsR = { x: w-80, y: h/2 };
    drawObserver(ctx, obsL.x, obsL.y, "#fb7185");
    drawObserver(ctx, obsR.x, obsR.y, "#5eead4");

    // perceived frequencies
    const fR = f * c/(c - vs); // observer ahead (source approaching)
    const fL = f * c/(c + vs); // observer behind (source receding)
    const valid = vs < c;

    // source
    const sx = state.current.sx, sy = h/2;
    const rg = ctx.createRadialGradient(sx,sy,0,sx,sy,20);
    rg.addColorStop(0,"#fff"); rg.addColorStop(1,"transparent");
    ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(sx,sy,20,0,7); ctx.fill();
    ctx.fillStyle="#fbbf24"; ctx.beginPath(); ctx.arc(sx,sy,8,0,7); ctx.fill();
    // velocity arrow
    ctx.strokeStyle="#fbbf24"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(sx,sy); ctx.lineTo(sx+vs*0.15, sy); ctx.stroke();
    const ah = Math.atan2(0,vs);
    ctx.fillStyle="#fbbf24"; ctx.beginPath();
    ctx.moveTo(sx+vs*0.15, sy);
    ctx.lineTo(sx+vs*0.15-8*Math.cos(ah-0.4), sy-8*Math.sin(ah-0.4));
    ctx.lineTo(sx+vs*0.15-8*Math.cos(ah+0.4), sy-8*Math.sin(ah+0.4));
    ctx.closePath(); ctx.fill();

    // labels under observers
    ctx.font="12px monospace"; ctx.textAlign="center";
    ctx.fillStyle="#fb7185";
    ctx.fillText(valid ? `f' = ${fL.toFixed(2)} Гц` : "сверхзвук", obsL.x, obsL.y+38);
    ctx.fillText("(сзади)", obsL.x, obsL.y+52);
    ctx.fillStyle="#5eead4";
    ctx.fillText(valid ? `f' = ${fR.toFixed(2)} Гц` : "конус Маха", obsR.x, obsR.y+38);
    ctx.fillText("(впереди)", obsR.x, obsR.y+52);
    ctx.textAlign="start";

    // HUD
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,220,66);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,220,66);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`c = ${c} м/с, v_s = ${vs} м/с`, 22, 34);
    ctx.fillText(`f_источник = ${f.toFixed(1)} Гц`, 22, 52);
    ctx.fillText(`M = v_s/c = ${(vs/c).toFixed(2)}`, 22, 70);
  }, [c, vs, f, running]);

  return (
    <SimShell title="Эффект Доплера" subtitle="Сжатие фронтов впереди, растяжение сзади"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="Скорость звука c" value={c} min={50} max={400} step={5} unit=" м/с" onChange={setC}/>
        <Slider label="Скорость источника v_s" value={vs} min={0} max={400} step={5} unit=" м/с" onChange={setVs}/>
        <Slider label="Частота источника f" value={f} min={0.5} max={6} step={0.1} unit=" Гц" onChange={setF}/>
      </>}
      formulas={<>
        <div>f' = f·c/(c ∓ v_s)</div>
        <div>− для приближения, + для удаления</div>
      </>}
      description="Когда v_s &gt; c — фронты обгоняют источник, образуется конус Маха (ударная волна)."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}

function drawObserver(ctx:CanvasRenderingContext2D, x:number, y:number, color:string){
  ctx.fillStyle=color;
  // head
  ctx.beginPath(); ctx.arc(x, y-12, 8, 0, 7); ctx.fill();
  // body triangle
  ctx.beginPath();
  ctx.moveTo(x-12, y+18); ctx.lineTo(x+12, y+18); ctx.lineTo(x, y-2); ctx.closePath(); ctx.fill();
}
