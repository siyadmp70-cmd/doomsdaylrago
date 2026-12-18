"use client";

import { useEffect, useRef } from "react";
import { gsap, SplitText } from "@/lib/motion";

const PANELS = [
  { id: "wakanda", focus: "32%", n: "01", name: "Wakanda", line: "The kingdom that never kneels." },
  { id: "asgard", focus: "22%", n: "02", name: "Asgard", line: "Thunder, one more time." },
  { id: "xmen", focus: "55%", n: "03", name: "X-Men", line: "Out of the shadows, into the war." },
  { id: "ff", focus: "74%", n: "04", name: "Fantastic Four", line: "The first family crosses over." },
  { id: "avengers", focus: "48%", n: "05", name: "Avengers", line: "Earth's mightiest, assembled." },
];

/**
 * III · The Last Stand. Pinned horizontal gallery: the track slides left as
 * you scroll, panels skew with scroll velocity, footage drifts inside each
 * slanted frame and plays in slow motion while on screen.
 */
export default function Stand() {
  const root = useRef<HTMLElement>(null);
  const track = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let focus: (() => void) | null = null;
    const ctx = gsap.context(() => {
      const t = track.current!;
      const dist = () => t.scrollWidth - window.innerWidth;
      const skew = gsap.quickTo(".stand__panel", "skewX", { duration: 0.6, ease: "power3.out" });
      // depth-of-field: the panel nearest the centre is lit and forward, the rest recede
      const panels = gsap.utils.toArray<HTMLElement>(".stand__panel");
      const vids = panels.map((p) => p.querySelector("video")!);
      focus = () => {
        // measure directly: a ScrollTrigger on a pinned element misreports while pinned
        const box = root.current!.getBoundingClientRect();
        if (box.bottom < 0 || box.top > window.innerHeight) {
          vids.forEach((v) => !v.paused && v.pause());
          return;
        }
        const cx = window.innerWidth / 2;
        panels.forEach((p, i) => {
          const r = p.getBoundingClientRect();
          const d = Math.min(1, Math.abs(r.left + r.width / 2 - cx) / (window.innerWidth * 0.55));
          p.style.setProperty("--f", (1 - d).toFixed(3));
          // only panels on screen decode their 2560 clip
          const v = vids[i];
          const on = r.right > -40 && r.left < window.innerWidth + 40;
          if (on && v.paused) v.play().catch(() => {});
          else if (!on && !v.paused) v.pause();
        });
      };
      gsap.ticker.add(focus);


      const slide = gsap.to(t, {
        x: () => -dist(),
        ease: "none",
        scrollTrigger: {
          trigger: root.current,
          start: "top top",
          end: () => `+=${dist()}`,
          pin: true,
          scrub: 1,
          invalidateOnRefresh: true,
          onUpdate: (st) => {
            skew(gsap.utils.clamp(-6, 6, st.getVelocity() / -320));
            gsap.set(bar.current, { scaleX: st.progress });
            const i = Math.min(PANELS.length, Math.floor(st.progress * PANELS.length) + 1);
            if (count.current) count.current.textContent = String(i).padStart(2, "0");
          },
        },
      });

      // footage drifts inside each frame (parallax against the track)
      gsap.utils.toArray<HTMLElement>(".stand__media").forEach((m) => {
        gsap.fromTo(
          m,
          { xPercent: -10 },
          {
            xPercent: 10,
            ease: "none",
            scrollTrigger: { trigger: m.parentElement, containerAnimation: slide, start: "left right", end: "right left", scrub: true },
          }
        );
      });

      // panels lift in as they enter
      gsap.utils.toArray<HTMLElement>(".stand__panel").forEach((p) => {
        gsap.from(p.querySelectorAll(".stand__name, .stand__line, .stand__num"), {
          yPercent: 60,
          autoAlpha: 0,
          stagger: 0.08,
          duration: 1.1,
          ease: "expo.out",
          scrollTrigger: { trigger: p, containerAnimation: slide, start: "left 75%" },
        });
      });

      // heading
      const split = SplitText.create(".stand__title", { type: "lines,words", mask: "lines", wordsClass: "word" });
      gsap.from(split.words, {
        yPercent: 110,
        duration: 1.3,
        ease: "expo.out",
        stagger: 0.05,
        scrollTrigger: { trigger: root.current, start: "top 70%" },
      });


    }, root);
    return () => {
      if (focus) gsap.ticker.remove(focus);
      ctx.revert();
    };
  }, []);

  return (
    <section id="stand" ref={root} className="stand">
      <div ref={track} className="stand__track">
        <header className="stand__intro">
          <p className="stand__kicker t-tech">III · The Last Stand</p>
          <h2 className="stand__title t-display">
            Every world sends its <em>last defenders</em>
          </h2>
          <p className="stand__lede">
            Heroes from every corner of the multiverse, on one battlefield, against one man. Scroll to meet them.
          </p>
        </header>

        {PANELS.map((p) => (
          <article key={p.id} className="stand__panel" data-cursor={p.name}>
            <div className="stand__frame">
              <div className="stand__media">
                <video src={`/media/stand-${p.id}.mp4`} poster={`/media/stand-${p.id}.webp`} muted loop playsInline preload="metadata" style={{ objectPosition: `${p.focus} 50%` }} />
              </div>
              <div className="stand__shade" />
              <div className="stand__dim" aria-hidden />
            </div>
            <span className="stand__num">{p.n}</span>
            <div className="stand__copy">
              <h3 className="stand__name t-display">{p.name}</h3>
              <p className="stand__line t-tech">{p.line}</p>
            </div>
          </article>
        ))}

        <div className="stand__end">
          <p className="t-display">
            Together.
            <br />
            <em>Or not at all.</em>
          </p>
        </div>
      </div>

      <div className="stand__hud t-tech">
        <span>
          <span ref={count}>01</span> / 05
        </span>
        <div className="stand__rail">
          <div ref={bar} className="stand__bar" />
        </div>
        <span>Scroll →</span>
      </div>
    </section>
  );
}
