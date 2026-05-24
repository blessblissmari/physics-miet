import { type ReactNode } from "react";
import { Link } from "react-router-dom";

type Props = {
  title: string;
  subtitle?: string;
  description?: ReactNode;
  formulas?: ReactNode;
  controls: ReactNode;
  children: ReactNode; // canvas
};

export default function SimShell({ title, subtitle, description, formulas, controls, children }: Props) {
  return (
    <div className="p-6 max-w-[1400px] mx-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <Link to="/" className="text-xs text-[var(--color-muted)] hover:text-[var(--color-accent)]">← все стенды</Link>
          <h1 className="text-2xl font-semibold mt-1">{title}</h1>
          {subtitle && <div className="text-sm text-[var(--color-muted)]">{subtitle}</div>}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_320px] gap-4">
        <div className="canvas-wrap aspect-[16/10] min-h-[420px]">
          {children}
        </div>
        <aside className="panel p-4 space-y-4">
          <div>
            <div className="text-xs uppercase tracking-wider text-[var(--color-muted)] mb-2">Параметры</div>
            <div className="space-y-3">{controls}</div>
          </div>
          {formulas && (
            <div className="pt-3 border-t border-[var(--color-line)]">
              <div className="text-xs uppercase tracking-wider text-[var(--color-muted)] mb-2">Формулы</div>
              <div className="text-sm font-mono text-[var(--color-text)] space-y-1">{formulas}</div>
            </div>
          )}
          {description && (
            <div className="pt-3 border-t border-[var(--color-line)]">
              <div className="text-xs uppercase tracking-wider text-[var(--color-muted)] mb-2">О стенде</div>
              <div className="text-sm text-[var(--color-muted)] leading-relaxed">{description}</div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

export function Slider({ label, value, min, max, step=0.01, unit="", onChange }:{
  label: string; value: number; min: number; max: number; step?: number; unit?: string; onChange: (v:number)=>void;
}) {
  return (
    <div>
      <div className="flex justify-between text-xs mb-1">
        <span className="text-[var(--color-muted)]">{label}</span>
        <span className="font-mono text-[var(--color-text)]">{value.toFixed(step < 1 ? 2 : 0)}{unit}</span>
      </div>
      <input type="range" min={min} max={max} step={step} value={value} onChange={e=>onChange(parseFloat(e.target.value))} />
    </div>
  );
}

export function Toggle({ label, value, onChange }:{ label:string; value:boolean; onChange:(v:boolean)=>void; }) {
  return (
    <label className="flex items-center justify-between text-xs cursor-pointer">
      <span className="text-[var(--color-muted)]">{label}</span>
      <span
        onClick={()=>onChange(!value)}
        className={"w-9 h-5 rounded-full relative transition " + (value ? "bg-[var(--color-accent)]" : "bg-[var(--color-line)]")}>
        <span className={"absolute top-0.5 w-4 h-4 rounded-full bg-white transition-all " + (value ? "left-[18px]" : "left-0.5")}/>
      </span>
    </label>
  );
}
