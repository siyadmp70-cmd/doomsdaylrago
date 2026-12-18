"use client";

import { useEffect, useRef, useState } from "react";
import { gsap } from "@/lib/motion";

/**
 * Doom-tech targeting reticle.
 * - free: four corner brackets that stretch along the direction of travel
 * - target lock: over links / buttons the brackets snap out to frame the element
 * - label: [data-cursor="Play"] grows the reticle with a caption
 * - a faint emerald comet trail follows the pointer
 */
export default function Cursor() {
  const root = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLDivElement>(null);
  const ret = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const trail = useRef<HTMLCanvasElement>(null);
  const [label, setLabel] = useState("");

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches) return;
    const R = ret.current!;
    const B = body.current!;
    const dx = gsap.quickTo(dot.current, "x", { duration: 0.06 });
    const dy = gsap.quickTo(dot.current, "y", { duration: 0.06 });
    const rx = gsap.quickTo(R, "x", { duration: 0.45, ease: "power3.out" });
    const ry = gsap.quickTo(R, "y", { duration: 0.45, ease: "power3.out" });
    const rw = gsap.quickTo(R, "width", { duration: 0.5, ease: "expo.out" });
    const rh = gsap.quickTo(R, "height", { duration: 0.5, ease: "expo.out" });
    const sx = gsap.quickTo(B, "scaleX", { duration: 0.35, ease: "power3.out" });
    const sy = gsap.quickTo(B, "scaleY", { duration: 0.35, ease: "power3.out" });
    gsap.set(R, { width: 34, height: 34, xPercent: -50, yPercent: -50 });

    // ---- trail canvas
    const c = trail.current!;
    const ctx = c.getContext("2d")!;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const size = () => {
      c.width = innerWidth * dpr;
      c.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    size();
    window.addEventListener("resize", size);
    const pts: { x: number; y: number; t: number }[] = [];

    let px = innerWidth / 2,
      py = innerHeight / 2,
      lx = px,
      ly = py,
      locked: Element | null = null,
      big = false;

    const move = (e: PointerEvent) => {
      px = e.clientX;
      py = e.clientY;
      dx(px);
      dy(py);
      pts.push({ x: px, y: py, t: performance.now() });
      const t = e.target instanceof Element ? e.target : null;
      const labelled = t?.closest<HTMLElement>("[data-cursor]") ?? null;
      const link = labelled ? null : t?.closest("a, button, [data-cursor-link]") ?? null;
      big = !!labelled;
      setLabel(labelled?.dataset.cursor ?? "");
      root.current?.classList.toggle("is-label", big);
      root.current?.classList.toggle("is-lock", !!link);
      locked = link;
    };

    const tick = () => {
      // reticle geometry
      if (locked) {
        const r = locked.getBoundingClientRect();
        rx(r.left + r.width / 2);
        ry(r.top + r.height / 2);
        rw(r.width + 16);
        rh(r.height + 16);
        sx(1);
        sy(1);
      } else {
        rx(px);
        ry(py);
        const s = big ? 112 : 34;
        rw(s);
        rh(s);
        // velocity stretch along the travel direction
        const vx = px - lx,
          vy = py - ly;
        const v = Math.min(Math.hypot(vx, vy), 80);
        if (!big && v > 0.5) gsap.set(B, { rotation: (Math.atan2(vy, vx) * 180) / Math.PI });
        sx(big ? 1 : 1 + v / 90);
        sy(big ? 1 : 1 - v / 260);
      }
      lx = px;
      ly = py;

      // comet trail
      const now = performance.now();
      while (pts.length && now - pts[0].t > 320) pts.shift();
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      ctx.globalCompositeOperation = "lighter";
      ctx.lineCap = "round";
      for (let i = 1; i < pts.length; i++) {
        const k = 1 - (now - pts[i].t) / 320;
        ctx.strokeStyle = `rgba(57,255,136,${0.32 * k})`;
        ctx.lineWidth = 3.2 * k;
        ctx.beginPath();
        ctx.moveTo(pts[i - 1].x, pts[i - 1].y);
        ctx.lineTo(pts[i].x, pts[i].y);
        ctx.stroke();
      }
    };
    gsap.ticker.add(tick);

    const hide = () => gsap.to(root.current, { autoAlpha: 0, duration: 0.3 });
    const show = () => gsap.to(root.current, { autoAlpha: 1, duration: 0.3 });
    const down = () => gsap.to(B, { scale: 0.8, duration: 0.15, overwrite: "auto" });
    const up = () => gsap.to(B, { scale: 1, duration: 0.5, ease: "elastic.out(1, 0.5)", overwrite: "auto" });
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.addEventListener("pointerleave", hide);
    document.addEventListener("pointerenter", show);
    return () => {
      gsap.ticker.remove(tick);
      window.removeEventListener("resize", size);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.removeEventListener("pointerleave", hide);
      document.removeEventListener("pointerenter", show);
    };
  }, []);

  return (
    <div ref={root} className="cursor" aria-hidden>
      <canvas ref={trail} className="cursor__trail" />
      <div ref={ret} className="cursor__reticle">
        <div ref={body} className="cursor__body">
          <i />
          <i />
          <i />
          <i />
        </div>
        <span className="cursor__label">{label}</span>
      </div>
      <div ref={dot} className="cursor__dot" />
    </div>
  );
}
