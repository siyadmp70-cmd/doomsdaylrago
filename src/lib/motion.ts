"use client";

import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";
import type Lenis from "lenis";

if (typeof window !== "undefined") {
  gsap.registerPlugin(ScrollTrigger, SplitText);
}

export { gsap, ScrollTrigger, SplitText };

/** Shared smooth-scroll instance (set by <Experience/>). */
export const scroller: { lenis: Lenis | null } = { lenis: null };

export const reducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const GLYPHS = "ΔΩ▓▒░<>/\\|—=+*#01";

/**
 * Decode-style text scramble: characters resolve left to right from noise.
 * Used on labels, nav links and buttons.
 */
export function scramble(el: HTMLElement, text?: string, duration = 0.7) {
  const final = text ?? el.dataset.text ?? el.textContent ?? "";
  el.dataset.text = final;
  const state = { p: 0 };
  gsap.killTweensOf(state);
  return gsap.to(state, {
    p: 1,
    duration,
    ease: "none",
    onUpdate() {
      const reveal = Math.floor(state.p * final.length);
      let out = "";
      for (let i = 0; i < final.length; i++) {
        const ch = final[i];
        if (i < reveal || ch === " ") out += ch;
        else out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
      }
      el.textContent = out;
    },
    onComplete() {
      el.textContent = final;
    },
  });
}
