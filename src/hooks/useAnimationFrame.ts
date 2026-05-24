import { useEffect, useRef } from "react";

export function useAnimationFrame(callback: (dt: number, t: number) => void, deps: unknown[] = []) {
  const cbRef = useRef(callback);
  cbRef.current = callback;
  useEffect(() => {
    let raf = 0;
    let last = performance.now();
    let start = last;
    const loop = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      cbRef.current(dt, (now - start) / 1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}

export function useCanvas(draw: (ctx: CanvasRenderingContext2D, w:number, h:number, dt:number, t:number) => void, deps: unknown[] = []) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cvs = ref.current; if (!cvs) return;
    const ctx = cvs.getContext("2d")!;
    let raf = 0; let last = performance.now(); const start = last;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const resize = () => {
      const r = cvs.getBoundingClientRect();
      cvs.width = Math.floor(r.width * dpr);
      cvs.height = Math.floor(r.height * dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(cvs);
    const loop = (now: number) => {
      const dt = Math.min((now-last)/1000, 0.05); last = now;
      const r = cvs.getBoundingClientRect();
      draw(ctx, r.width, r.height, dt, (now-start)/1000);
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return ref;
}
