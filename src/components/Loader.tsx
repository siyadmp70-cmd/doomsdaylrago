"use client";

import { useEffect, useRef, useState } from "react";
import { gsap, scramble, reducedMotion } from "@/lib/motion";
import Button from "./Button";

type Props = {
  /** Curtain starts lifting: hero should start its entrance now. */
  onReveal: () => void;
  /** Loader fully gone. */
  onDone: () => void;
};

const RING = 2 * Math.PI * 41;

/**
 * The Marvel intro plays as the loader. As its red card fades, a doom-green
 * seam ignites along the bottom edge and the whole loader lifts away like a
 * curtain, the footage counter-parallaxing, revealing the hero beneath.
 */
export default function Loader({ onReveal, onDone }: Props) {
  const root = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const ring = useRef<SVGCircleElement>(null);
  const seam = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const ui = useRef<HTMLDivElement>(null);
  const fired = useRef(false);
  const [muted, setMuted] = useState(true);
  const [blocked, setBlocked] = useState(false);

  const lift = () => {
    if (fired.current) return;
    fired.current = true;
    const v = video.current;
    const tl = gsap.timeline({
      onComplete: () => {
        v?.pause();
        onDone();
      },
    });
    tl.to(ui.current, { autoAlpha: 0, duration: 0.4 })
      .to(seam.current, { scaleX: 1, duration: 0.7, ease: "expo.out" }, 0)
      .add(() => onReveal(), 0.45)
      .to(root.current, { yPercent: -100, duration: 1.6, ease: "expo.inOut" }, 0.45)
      .to(inner.current, { yPercent: 55, duration: 1.6, ease: "expo.inOut" }, 0.45)
      .to(v, { volume: 0, duration: 1.2 }, 0.45);
  };

  useEffect(() => {
    document.body.classList.add("is-loading");
    const v = video.current!;
    if (reducedMotion()) {
      gsap.delayedCall(0.2, lift);
      return () => document.body.classList.remove("is-loading");
    }
    v.play().catch(() => setBlocked(true));
    const tick = () => {
      if (!v.duration) return;
      const p = Math.min(1, v.currentTime / (v.duration - 0.95));
      if (ring.current) ring.current.style.strokeDashoffset = String(RING * (1 - p));
      if (count.current) count.current.textContent = String(Math.round(p * 100)).padStart(2, "0");
      // hand off while the red MARVEL card dims
      if (v.currentTime >= v.duration - 0.95) lift();
    };
    v.addEventListener("timeupdate", tick);
    v.addEventListener("ended", lift);
    document.querySelectorAll<HTMLElement>(".loader [data-scramble]").forEach((el, i) =>
      gsap.delayedCall(0.3 + i * 0.15, () => scramble(el, undefined, 0.9))
    );
    return () => {
      v.removeEventListener("timeupdate", tick);
      v.removeEventListener("ended", lift);
      document.body.classList.remove("is-loading");
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleSound = () => {
    const v = video.current!;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const enter = () => {
    const v = video.current!;
    v.muted = false;
    setMuted(false);
    setBlocked(false);
    v.play().catch(lift);
  };

  return (
    <div ref={root} className="loader" aria-label="Intro">
      <div ref={inner} className="loader__inner">
        <video
          ref={video}
          className="loader__video"
          src="/media/intro.mp4"
          muted
          playsInline
          preload="auto"
        />
        <div className="loader__shade" />
      </div>
      <div ref={seam} className="loader__seam" />

      <div ref={ui} className="loader__ui">
        <div className="loader__top">
          <p className="loader__credit t-tech">
            <span data-scramble>buildwith.gautam</span>
            <span data-scramble>presents</span>
          </p>
          <button className="loader__sound t-tech" onClick={toggleSound} aria-pressed={!muted}>
            <span className={`sound-bars${muted ? "" : " is-on"}`}>
              <i />
              <i />
              <i />
              <i />
            </span>
            Sound {muted ? "off" : "on"}
          </button>
        </div>

        {blocked ? (
          <div className="loader__enter">
            <Button onClick={enter}>Enter Latveria</Button>
          </div>
        ) : (
          <span />
        )}

        <div className="loader__bottom">
          <div className="loader__count">
            <span className="loader__num">
              <span ref={count}>00</span>
              <sup>%</sup>
            </span>
            <span className="loader__status t-tech">
              <span data-scramble>Establishing incursion link</span>
              <span data-scramble>Earth-616 → Earth-828</span>
            </span>
          </div>
          <button className="loader__skip t-tech" onClick={lift} aria-label="Skip intro" data-cursor-link>
            <svg viewBox="0 0 90 90" aria-hidden>
              <circle cx="45" cy="45" r="41" className="loader__track" />
              <circle
                ref={ring}
                cx="45"
                cy="45"
                r="41"
                className="loader__ring"
                style={{ strokeDasharray: RING, strokeDashoffset: RING }}
              />
            </svg>
            <span>Skip</span>
          </button>
        </div>
      </div>
    </div>
  );
}
