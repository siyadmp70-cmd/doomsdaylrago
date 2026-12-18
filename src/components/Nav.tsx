"use client";

import { useEffect, useRef } from "react";
import { gsap, scramble, scroller } from "@/lib/motion";
import Button from "./Button";

const LINKS = [
  { id: "mask", n: "01", label: "The Mask" },
  { id: "incursion", n: "02", label: "Incursion" },
  { id: "stand", n: "03", label: "Last Stand" },
  { id: "kneel", n: "04", label: "Kneel" },
  { id: "doomsday", n: "05", label: "Doomsday" },
];

/** Doom's mask reduced to a glyph: hood arch, brow line, eye slits, mouth grille. */
export function DoomMark({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 40 40" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
      <path d="M20 2 37 20 20 38 3 20Z" strokeOpacity=".45" />
      <path d="M12.5 13.5c0-4 3.4-6.5 7.5-6.5s7.5 2.5 7.5 6.5V26l-7.5 6-7.5-6Z" />
      <path d="M14.5 17.5h4M21.5 17.5h4" strokeWidth="1.8" />
      <path d="M20 14v12M16.5 26.5h7" />
    </svg>
  );
}

export default function Nav({ show }: { show: boolean }) {
  const root = useRef<HTMLElement>(null);

  // drop in after the curtain lifts
  useEffect(() => {
    const el = root.current!;
    if (!show) {
      gsap.set(el, { autoAlpha: 0, y: -30 });
      return;
    }
    gsap.to(el, { autoAlpha: 1, y: 0, duration: 1.2, ease: "expo.out", delay: 1.5 });
  }, [show]);

  // hide on scroll down, reveal on scroll up
  useEffect(() => {
    let last = 0;
    const onScroll = () => {
      const y = window.scrollY;
      root.current?.classList.toggle("is-hidden", y > last && y > 160);
      last = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const go = (id: string) => (e: React.MouseEvent) => {
    e.preventDefault();
    scroller.lenis?.scrollTo(`#${id}`, { duration: 2, easing: (t) => 1 - Math.pow(1 - t, 4) });
  };

  return (
    <header ref={root} className="nav">
      <a href="#mask" className="brand" onClick={go("mask")} aria-label="Doomsday home">
        <DoomMark className="brand__mark" />
        <span className="brand__word">
          <strong>DOOMSDAY</strong>
          <span className="t-tech">Earth-828 · Latveria</span>
        </span>
      </a>

      <nav aria-label="Sections">
        <ul className="nav__links">
          {LINKS.map((l) => (
            <li key={l.id}>
              <a
                href={`#${l.id}`}
                className="nav__link t-tech"
                onClick={go(l.id)}
                onPointerEnter={(e) => {
                  const s = (e.currentTarget as HTMLElement).querySelector("span");
                  if (s) scramble(s, l.label, 0.45);
                }}
              >
                <em>{l.n}</em>
                <span>{l.label}</span>
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <div className="nav__cta">
        <Button href="#doomsday" size="sm" variant="ghost" onClick={undefined}>
          Tickets
        </Button>
      </div>
    </header>
  );
}
