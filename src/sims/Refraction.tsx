import { useState } from "react";
import SimShell, { Slider, Toggle } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function Refraction() {
  const [n1, setN1] = useState(1.0);
  const [n2, setN2] = useState(1.5);
  const [theta1, setTheta1] = useState(35);
  const [showWaves, setShowWaves] = useState(true);

  const ref = useCanvas((ctx, w, h, _dt, t) => {
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);

    const surfaceY = h/2;
    // media
    const top = ctx.createLinearGradient(0,0,0,surfaceY);
    top.addColorStop(0,`rgba(120,180,255,${n1*0.04})`); top.addColorStop(1,`rgba(120,180,255,${n1*0.08})`);
    ctx.fillStyle=top; ctx.fillRect(0,0,w,surfaceY);
    const bot = ctx.createLinearGradient(0,surfaceY,0,h);
    bot.addColorStop(0, `rgba(56,189,248,${0.1+n2*0.08})`);
    bot.addColorStop(1, `rgba(14,116,144,${0.2+n2*0.08})`);
    ctx.fillStyle=bot; ctx.fillRect(0,surfaceY,w,h-surfaceY);
    // interface
    ctx.strokeStyle="#5eead4"; ctx.lineWidth=2;
    ctx.beginPath(); ctx.moveTo(0,surfaceY); ctx.lineTo(w,surfaceY); ctx.stroke();
    // normal
    ctx.strokeStyle="rgba(255,255,255,0.25)"; ctx.setLineDash([4,4]); ctx.lineWidth=1;
    ctx.beginPath(); ctx.moveTo(w/2, 30); ctx.lineTo(w/2, h-30); ctx.stroke(); ctx.setLineDash([]);

    const t1r = theta1*Math.PI/180;
    const sin2 = n1/n2*Math.sin(t1r);
    const tir = Math.abs(sin2) > 1;
    const t2r = tir ? 0 : Math.asin(sin2);
    const cx = w/2;
    const L = Math.min(w, h)*0.45;

    // incident ray
    const ix = cx - Math.sin(t1r)*L;
    const iy = surfaceY - Math.cos(t1r)*L;
    drawRay(ctx, ix, iy, cx, surfaceY, "#fbbf24", 3, showWaves ? t : 0, n1);
    // reflected ray
    const rx = cx + Math.sin(t1r)*L;
    const ry = surfaceY - Math.cos(t1r)*L;
    drawRay(ctx, cx, surfaceY, rx, ry, "rgba(251,191,36,0.5)", 2, 0, n1);
    // refracted or TIR
    if (!tir) {
      const tx = cx + Math.sin(t2r)*L;
      const ty = surfaceY + Math.cos(t2r)*L;
      drawRay(ctx, cx, surfaceY, tx, ty, "#5eead4", 3, showWaves ? t : 0, n2);
    } else {
      // Total internal reflection: only reflected
      ctx.fillStyle="#fb7185"; ctx.font="12px monospace";
      ctx.fillText("полное внутреннее отражение", w-260, h-30);
    }

    // angle arcs
    drawArc(ctx, cx, surfaceY, 60, -Math.PI/2-t1r, -Math.PI/2, "#fbbf24", `θ₁=${theta1.toFixed(0)}°`);
    drawArc(ctx, cx, surfaceY, 60, -Math.PI/2, -Math.PI/2+t1r, "rgba(251,191,36,0.5)");
    if (!tir) drawArc(ctx, cx, surfaceY, 60, Math.PI/2-t2r, Math.PI/2, "#5eead4", `θ₂=${(t2r*180/Math.PI).toFixed(1)}°`);

    // labels
    ctx.fillStyle="#5eead4"; ctx.font="12px monospace";
    ctx.fillText(`n₁ = ${n1.toFixed(2)}`, 20, surfaceY-20);
    ctx.fillText(`n₂ = ${n2.toFixed(2)}`, 20, surfaceY+30);

    // HUD
    const thetaC = n1>n2 ? Math.asin(n2/n1)*180/Math.PI : 0;
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(w-240,14,226,72);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(w-240,14,226,72);
    ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.fillText(`n₁ sin θ₁ = n₂ sin θ₂`, w-230, 34);
    ctx.fillText(`v = c/n: v₁=${(3e8/n1/1e8).toFixed(2)}·10⁸ м/с`, w-230, 52);
    if (n1>n2) ctx.fillText(`θ_крит = ${thetaC.toFixed(1)}°`, w-230, 70);
  }, [n1, n2, theta1, showWaves]);

  return (
    <SimShell title="Преломление света" subtitle="Закон Снеллиуса · полное внутреннее отражение"
      controls={<>
        <Slider label="n₁ (среда 1)" value={n1} min={1.0} max={2.5} step={0.01} onChange={setN1}/>
        <Slider label="n₂ (среда 2)" value={n2} min={1.0} max={2.5} step={0.01} onChange={setN2}/>
        <Slider label="Угол падения θ₁" value={theta1} min={0} max={89} step={1} unit="°" onChange={setTheta1}/>
        <Toggle label="Волновой фронт" value={showWaves} onChange={setShowWaves}/>
        <div className="grid grid-cols-2 gap-2 text-xs text-[var(--color-muted)]">
          <button className="btn" onClick={()=>{setN1(1);setN2(1.33);}}>воздух→вода</button>
          <button className="btn" onClick={()=>{setN1(1);setN2(1.5);}}>воздух→стекло</button>
          <button className="btn" onClick={()=>{setN1(1.5);setN2(1);}}>стекло→воздух</button>
          <button className="btn" onClick={()=>{setN1(1);setN2(2.42);}}>воздух→алмаз</button>
        </div>
      </>}
      formulas={<>
        <div>n₁·sin θ₁ = n₂·sin θ₂</div>
        <div>θ_крит = arcsin(n₂/n₁), при n₁ &gt; n₂</div>
      </>}
      description="Луч ломается к нормали в более плотной среде. При обратном переходе и больших углах — полное отражение."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}

function drawRay(ctx:CanvasRenderingContext2D, x1:number,y1:number,x2:number,y2:number,color:string,thick:number, t:number, n:number){
  ctx.strokeStyle=color; ctx.lineWidth=thick;
  ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2); ctx.stroke();
  if (t>0) {
    // wavefront markers perpendicular to ray
    const dx = x2-x1, dy = y2-y1; const L = Math.hypot(dx,dy);
    const ux = dx/L, uy = dy/L; const nx = -uy, ny = ux;
    const spacing = 30/n;
    const offset = (t*60) % spacing;
    ctx.strokeStyle = color; ctx.globalAlpha = 0.5;
    for (let s = offset; s < L; s += spacing){
      const px = x1 + ux*s, py = y1+uy*s;
      ctx.beginPath();
      ctx.moveTo(px+nx*8, py+ny*8); ctx.lineTo(px-nx*8, py-ny*8); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
}
function drawArc(ctx:CanvasRenderingContext2D, x:number,y:number,r:number,a1:number,a2:number,color:string,label?:string){
  ctx.strokeStyle=color; ctx.lineWidth=1.5;
  ctx.beginPath(); ctx.arc(x,y,r,a1,a2); ctx.stroke();
  if (label){
    const ma = (a1+a2)/2;
    ctx.fillStyle=color; ctx.font="11px monospace";
    ctx.fillText(label, x+Math.cos(ma)*(r+8), y+Math.sin(ma)*(r+8));
  }
}
