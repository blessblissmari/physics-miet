import { useState } from "react";
import SimShell, { Slider } from "../components/SimShell";
import { useCanvas } from "../hooks/useAnimationFrame";

export default function Lever() {
  const [m1, setM1] = useState(3);
  const [m2, setM2] = useState(1);
  const [a1, setA1] = useState(1);
  const [a2, setA2] = useState(3);

  const ref = useCanvas((ctx, w, h) => {
    ctx.fillStyle="#06080e"; ctx.fillRect(0,0,w,h);
    const cx = w/2, cy = h*0.55;
    const scale = Math.min(w*0.35/Math.max(a1,a2,1), 100);

    const tau1 = m1*a1, tau2 = m2*a2;
    const tilt = Math.atan2(tau2-tau1, (m1+m2)*5) * 0.35;
    const balanced = Math.abs(tau1-tau2) < 0.05;

    // fulcrum
    ctx.fillStyle="#2a3142"; ctx.strokeStyle="#5eead4"; ctx.lineWidth=2;
    ctx.beginPath();
    ctx.moveTo(cx, cy); ctx.lineTo(cx-30, cy+60); ctx.lineTo(cx+30, cy+60); ctx.closePath();
    ctx.fill(); ctx.stroke();

    // beam
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(tilt);
    const beamL = Math.max(a1,a2)*scale + 60;
    const grd = ctx.createLinearGradient(0,-10,0,10);
    grd.addColorStop(0,"#475569"); grd.addColorStop(1,"#1e293b");
    ctx.fillStyle=grd;
    ctx.fillRect(-beamL, -8, beamL*2, 16);
    ctx.strokeStyle="#5eead4"; ctx.strokeRect(-beamL,-8,beamL*2,16);
    // tick marks for arms
    ctx.strokeStyle="rgba(94,234,212,0.4)";
    for (let i=-Math.floor(beamL/scale); i<=Math.floor(beamL/scale); i++){
      ctx.beginPath(); ctx.moveTo(i*scale, -8); ctx.lineTo(i*scale, -14); ctx.stroke();
    }
    // weight 1 (left)
    const r1 = Math.cbrt(m1)*18;
    ctx.fillStyle="#5eead4";
    ctx.beginPath(); ctx.arc(-a1*scale, -8-r1, r1, 0, 7); ctx.fill();
    ctx.fillStyle="#0a0d14"; ctx.font="bold 12px sans-serif"; ctx.textAlign="center";
    ctx.fillText(`${m1}кг`, -a1*scale, -8-r1+4);
    // weight 2 (right)
    const r2 = Math.cbrt(m2)*18;
    ctx.fillStyle="#fbbf24";
    ctx.beginPath(); ctx.arc(a2*scale, -8-r2, r2, 0, 7); ctx.fill();
    ctx.fillStyle="#0a0d14"; ctx.fillText(`${m2}кг`, a2*scale, -8-r2+4);
    ctx.textAlign="start";

    // arm labels
    ctx.strokeStyle="#5eead4"; ctx.fillStyle="#5eead4"; ctx.font="11px monospace";
    ctx.setLineDash([3,3]);
    ctx.beginPath(); ctx.moveTo(-a1*scale, 16); ctx.lineTo(0,16); ctx.stroke();
    ctx.fillText(`a₁=${a1.toFixed(2)} м`, -a1*scale/2-20, 28);
    ctx.strokeStyle="#fbbf24"; ctx.fillStyle="#fbbf24";
    ctx.beginPath(); ctx.moveTo(0,16); ctx.lineTo(a2*scale,16); ctx.stroke();
    ctx.fillText(`a₂=${a2.toFixed(2)} м`, a2*scale/2-20, 28);
    ctx.setLineDash([]);

    ctx.restore();

    // HUD
    ctx.fillStyle="rgba(13,17,28,0.7)"; ctx.fillRect(14,14,260,84);
    ctx.strokeStyle="rgba(94,234,212,0.3)"; ctx.strokeRect(14,14,260,84);
    ctx.font="12px monospace";
    ctx.fillStyle="#5eead4"; ctx.fillText(`M₁ = m₁·a₁ = ${tau1.toFixed(2)} Н·м`, 22, 36);
    ctx.fillStyle="#fbbf24"; ctx.fillText(`M₂ = m₂·a₂ = ${tau2.toFixed(2)} Н·м`, 22, 54);
    ctx.fillStyle = balanced ? "#5eead4" : "#fb7185";
    ctx.fillText(balanced ? "● равновесие" : (tau1>tau2 ? "▼ перевес слева" : "▼ перевес справа"), 22, 76);

    // animation note text
    ctx.fillStyle="rgba(94,234,212,0.4)"; ctx.font="10px monospace";
    ctx.fillText("принцип: m₁·a₁ = m₂·a₂", 22, 96);
  }, [m1,m2,a1,a2]);

  return (
    <SimShell title="Принцип рычага" subtitle="Закон Архимеда: моменты сил уравновешиваются"
      controls={<>
        <Slider label="Масса m₁" value={m1} min={0.1} max={10} step={0.1} unit=" кг" onChange={setM1}/>
        <Slider label="Плечо a₁" value={a1} min={0.1} max={4} step={0.05} unit=" м" onChange={setA1}/>
        <Slider label="Масса m₂" value={m2} min={0.1} max={10} step={0.1} unit=" кг" onChange={setM2}/>
        <Slider label="Плечо a₂" value={a2} min={0.1} max={4} step={0.05} unit=" м" onChange={setA2}/>
        <button className="btn w-full" onClick={()=>{setA2((m1*a1)/Math.max(m2,0.01));}}>Уравновесить</button>
      </>}
      formulas={<>
        <div>M = F · ℓ</div>
        <div>m₁·a₁ = m₂·a₂ ⇒ равновесие</div>
      </>}
      description="Длинное плечо побеждает большую массу. Двиньте грузы — увидите, как рычаг кренится в сторону большего момента."
    >
      <canvas ref={ref} className="w-full h-full block" />
    </SimShell>
  );
}
