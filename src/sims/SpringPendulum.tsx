import { useRef, useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function SpringPendulum() {
  const [k, setK] = useState(15);
  const [m, setM] = useState(1);
  const [damp, setDamp] = useState(0.1);
  const [g, setG] = useState(9.81);
  const [running, setRunning] = useState(true);
  const state = useRef({ y: 0, vy: 0, trail: [] as number[] });

  const reset = () => { state.current = { y: -1.2, vy: 0, trail: [] }; };

  const ref = useCanvas((ctx, w, h, dt) => {
    const bg = ctx.createLinearGradient(0,0,0,h);
    bg.addColorStop(0,"#0a1020"); bg.addColorStop(1,"#060810");
    ctx.fillStyle=bg; ctx.fillRect(0,0,w,h);

    if (running) {
      const sub=8;
      for (let i=0;i<sub;i++){
        const ddt = dt/sub;
        // damped SHO about equilibrium
        // Use displacement from equilibrium: F = -k*y - c*v
        const aa = -(k/m)*state.current.y - damp*state.current.vy;
        state.current.vy += aa*ddt;
        state.current.y += state.current.vy*ddt;
      }
      state.current.trail.push(state.current.y);
      if (state.current.trail.length > 400) state.current.trail.shift();
    }

    const cx = w*0.4;
    const pivotY = 60;
    const scale = Math.min(120, (h-180)/2);
    const restL = (h-pivotY-100)/2;
    const bobY = pivotY + restL + state.current.y*scale;

    // ceiling
    ctx.fillStyle="#2a3142"; ctx.strokeStyle="#5eead4"; ctx.lineWidth=2;
    ctx.fillRect(cx-50, pivotY-12, 100, 8); ctx.strokeRect(cx-50, pivotY-12, 100, 8);
    for (let i=0;i<10;i++){
      ctx.beginPath();
      ctx.moveTo(cx-50+i*10, pivotY-4); ctx.lineTo(cx-58+i*10, pivotY+4);
      ctx.stroke();
    }

    // spring coils
    const coils = 16;
    const springLen = bobY - pivotY - 20;
    const coilW = 18;
    ctx.strokeStyle="#5eead4"; ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(cx, pivotY);
    for (let i=0;i<=coils*2;i++){
      const t = i/(coils*2);
      const yy = pivotY + 10 + t*springLen;
      const xx = cx + (i%2===0 ? -coilW : coilW);
      ctx.lineTo(xx, yy);
    }
    ctx.lineTo(cx, bobY-20);
    ctx.stroke();

    // bob
    const rg = ctx.createRadialGradient(cx,bobY,0,cx,bobY,40);
    rg.addColorStop(0,"rgba(94,234,212,0.4)"); rg.addColorStop(1,"transparent");
    ctx.fillStyle=rg; ctx.beginPath(); ctx.arc(cx,bobY,40,0,7); ctx.fill();
    const g2 = ctx.createRadialGradient(cx-8,bobY-8,2,cx,bobY,22);
    g2.addColorStop(0,"#a7f3d0"); g2.addColorStop(1,"#0d9488");
    ctx.fillStyle=g2; ctx.beginPath(); ctx.arc(cx,bobY,20,0,7); ctx.fill();

    // equilibrium line
    const eqY = pivotY+restL;
    ctx.strokeStyle="rgba(251,191,36,0.4)"; ctx.setLineDash([4,4]);
    ctx.beginPath(); ctx.moveTo(cx-80, eqY); ctx.lineTo(cx+80, eqY); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle="#fbbf24"; ctx.font="10px monospace";
    ctx.fillText("равновесие", cx+86, eqY+4);

    // y(t) plot
    const px=w*0.6, py=80, pw=w*0.35, ph=h-160;
    ctx.fillStyle="rgba(13,17,28,0.6)"; ctx.fillRect(px,py,pw,ph);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(px,py,pw,ph);
    ctx.fillStyle="#5eead4"; ctx.font="10px monospace";
    ctx.fillText("y(t)", px+8, py+14);
    ctx.strokeStyle="rgba(94,234,212,0.2)";
    ctx.beginPath(); ctx.moveTo(px, py+ph/2); ctx.lineTo(px+pw, py+ph/2); ctx.stroke();
    ctx.strokeStyle="#fbbf24"; ctx.lineWidth=2; ctx.beginPath();
    const n = state.current.trail.length;
    for (let i=0;i<n;i++){
      const xx = px + (i/Math.max(n-1,1))*pw;
      const yy = py+ph/2 + state.current.trail[i]*ph*0.3;
      if (i===0) ctx.moveTo(xx,yy); else ctx.lineTo(xx,yy);
    }
    ctx.stroke();

    // HUD
    const T = 2*Math.PI*Math.sqrt(m/k);
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,200,76);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,200,76);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`T = 2π√(m/k) = ${T.toFixed(2)} с`, 22, 34);
    ctx.fillText(`ω₀ = ${Math.sqrt(k/m).toFixed(2)} рад/с`, 22, 50);
    ctx.fillText(`y = ${state.current.y.toFixed(2)} м`, 22, 66);
    ctx.fillText(`v = ${state.current.vy.toFixed(2)} м/с`, 22, 82);
  }, [k,m,damp,g,running]);

  return (
    <SimShell title="Пружинный маятник" subtitle="Гармонический осциллятор с затуханием"
      controls={<>
        <div className="flex gap-2">
          <button className="btn btn-primary flex-1" onClick={()=>setRunning(r=>!r)}>{running?"Пауза":"Пуск"}</button>
          <button className="btn" onClick={reset}>Сброс</button>
        </div>
        <Slider label="Жёсткость k" value={k} min={1} max={80} step={0.5} unit=" Н/м" onChange={setK}/>
        <Slider label="Масса m" value={m} min={0.1} max={5} step={0.1} unit=" кг" onChange={setM}/>
        <Slider label="Затухание c" value={damp} min={0} max={2} step={0.05} onChange={setDamp}/>
        <Slider label="g" value={g} min={1} max={25} step={0.1} unit=" м/с²" onChange={setG}/>
      </>}
      formulas={<>
        <div>mÿ = −ky − cẏ</div>
        <div>T = 2π√(m/k)</div>
      </>}
      description="Жёсткая пружина — быстрые колебания. Тяжёлая масса — медленные. Затухание стирает амплитуду экспоненциально."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
