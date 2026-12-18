"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger } from "@/lib/motion";

const LINES = ["He does not ask.", "He does not fall.", "He is Doomsday."];

/**
 * IV · Kneel. The footage lives inside a giant KNEEL wordmark (SVG mask). Scroll
 * flies the camera through the middle E until the film fills the screen, then
 * three lines land over it, one per beat.
 */
export default function Kneel() {
  const root = useRef<HTMLElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const text = useRef<SVGTextElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      // aim the zoom at the stem of the middle E so we fly *into* the footage
      const aim = () => {
        const t = text.current!;
        const s = svg.current!;
        try {
          const e = t.getExtentOfChar(2);
          const vb = s.viewBox.baseVal;
          const r = s.getBoundingClientRect();
          const k = Math.min(r.width / vb.width, r.height / vb.height);
          const ox = (r.width - vb.width * k) / 2;
          const oy = (r.height - vb.height * k) / 2;
          const x = ox + (e.x + e.width * 0.1) * k;
          const y = oy + (e.y + e.height * 0.5) * k;
          gsap.set(s, { transformOrigin: `${x}px ${y}px` });
        } catch {
          gsap.set(s, { transformOrigin: "47% 52%" });
        }
      };
      aim();

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: "bottom bottom",
          scrub: 1,
          onRefresh: aim,
        },
      });
      tl.from(".kneel__word", { y: 120, autoAlpha: 0, duration: 0.12, ease: "power2.out" }, 0)
        .from(".kneel__kicker", { autoAlpha: 0, y: 20, duration: 0.08 }, 0.02)
        .to(".kneel__kicker", { autoAlpha: 0, duration: 0.06 }, 0.2)
        .to(svg.current, { scale: 46, duration: 0.5, ease: "power3.in" }, 0.2)
        .to(".kneel__outline", { autoAlpha: 0, duration: 0.12 }, 0.24)
        .to(".kneel__mask", { autoAlpha: 0, duration: 0.08 }, 0.62)
        .fromTo(".kneel__film", { scale: 1.25 }, { scale: 1, duration: 0.5 }, 0.2)
        .fromTo(".kneel__darken", { opacity: 0 }, { opacity: 0.45, duration: 0.5 }, 0.2);

      gsap.set(".kneel__line", { yPercent: 110 });
      gsap.utils.toArray<HTMLElement>(".kneel__line").forEach((el, i) => {
        const at = 0.7 + i * 0.09;
        tl.to(el, { yPercent: 0, duration: 0.07, ease: "power3.out" }, at);
      });
      tl.from(".kneel__sub", { autoAlpha: 0, y: 16, duration: 0.06 }, 0.95);

      ScrollTrigger.create({
        trigger: root.current,
        start: "top bottom",
        end: "bottom top",
        onToggle: (st) => (st.isActive ? video.current?.play().catch(() => {}) : video.current?.pause()),
      });
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="kneel" ref={root} className="kneel">
      <div className="kneel__sticky">
        <div className="kneel__film">
          <video ref={video} src="/media/kneel.mp4" poster="/media/kneel.webp" muted loop playsInline preload="metadata" />
        </div>
        <div className="kneel__darken" />
        <div className="kneel__grade" />

        <svg ref={svg} className="kneel__mask" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" aria-hidden>
          <defs>
            <mask id="kneel-cut">
              <rect width="1600" height="900" fill="#fff" />
              <text
                ref={text}
                className="kneel__word"
                x="800"
                y="450"
                textAnchor="middle"
                dominantBaseline="central"
                fill="#000"
              >
                KNEEL
              </text>
            </mask>
          </defs>
          <rect width="1600" height="900" fill="#050806" mask="url(#kneel-cut)" />
          <text className="kneel__word kneel__outline" x="800" y="450" textAnchor="middle" dominantBaseline="central">
            KNEEL
          </text>
        </svg>

        <p className="kneel__kicker t-tech">IV · Kneel</p>

        <div className="kneel__copy">
          {LINES.map((l, i) => (
            <span key={l} className="kneel__mline">
              <span className={`kneel__line t-display${i === 2 ? " is-last" : ""}`}>{l}</span>
            </span>
          ))}
          <p className="kneel__sub t-tech">Victor von Doom · Earth-828</p>
        </div>
      </div>
    </section>
  );
}
