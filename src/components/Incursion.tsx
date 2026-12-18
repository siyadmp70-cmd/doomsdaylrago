"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, SplitText } from "@/lib/motion";

/* The trailer's hit shots, in story order. */
const CARDS = [
  { id: "clash", label: "Thunder meets the mask" },
  { id: "odin", label: "Odinforce" },
  { id: "reign", label: "The reign" },
  { id: "battle", label: "Together, against him" },
];

/**
 * II · Incursion. One continuous reel: the screen pins and each shot wipes
 * up over the last like a film cut, while the outgoing shot pushes back and
 * dims beneath it. There is always footage on screen, so there are no gaps,
 * and only the two shots in play are decoding at any time.
 */
export default function Incursion() {
  const root = useRef<HTMLElement>(null);
  const reel = useRef<HTMLDivElement>(null);
  const count = useRef<HTMLSpanElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const ctx = gsap.context(() => {
      const split = SplitText.create(".inc__heading", { type: "lines,words", mask: "lines", wordsClass: "word" });
      gsap.from(split.words, {
        yPercent: 110,
        duration: 1.3,
        ease: "expo.out",
        stagger: 0.05,
        scrollTrigger: { trigger: ".inc__head", start: "top 75%" },
      });

      const cards = gsap.utils.toArray<HTMLElement>(".inc__card");
      const media = cards.map((c) => c.querySelector<HTMLElement>(".inc__media")!);
      const dims = cards.map((c) => c.querySelector<HTMLElement>(".inc__dim")!);
      const videos = cards.map((c) => c.querySelector("video")!);

      const OPEN = 0.7; // first shot opens from a letterbox
      const STEP = 1; // one transition per viewport of scroll
      const HOLD = 0.3; // each shot rests before the next cut
      const total = OPEN + HOLD + (cards.length - 1) * STEP + HOLD;

      const tl = gsap.timeline({
        defaults: { ease: "none" },
        scrollTrigger: {
          trigger: reel.current,
          start: "top top",
          end: () => `+=${window.innerHeight * (total - 0.4)}`,
          pin: true,
          scrub: 1,
          anticipatePin: 1,
          invalidateOnRefresh: true,
          onUpdate: (st) => {
            const t = st.progress * total;
            const active = gsap.utils.clamp(0, cards.length - 1, Math.floor((t - OPEN - HOLD) / STEP + 1));
            if (count.current) count.current.textContent = String(active + 1).padStart(2, "0");
            gsap.set(bar.current, { scaleX: st.progress });
            // decode only the shot on screen and the one about to cut in
            videos.forEach((v, i) => {
              const live = i === active || i === active + 1;
              if (live && v.paused) v.play().catch(() => {});
              else if (!live && !v.paused) v.pause();
            });
          },
          onLeave: () => videos.forEach((v) => v.pause()),
          onLeaveBack: () => videos.forEach((v) => v.pause()),
        },
      });

      // open: the first shot grows from a letterbox to full frame
      tl.fromTo(cards[0], { clipPath: "inset(20% 16% 20% 16% round 28px)" }, { clipPath: "inset(0% 0% 0% 0% round 0px)", duration: OPEN, ease: "power2.inOut" }, 0)
        .fromTo(media[0], { scale: 1.3 }, { scale: 1.06, duration: OPEN + HOLD + STEP }, 0);

      // cuts: each next shot wipes up from below; the outgoing one pushes back
      for (let i = 1; i < cards.length; i++) {
        const at = OPEN + HOLD + (i - 1) * STEP;
        tl.fromTo(cards[i], { clipPath: "inset(100% 0% 0% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: STEP * 0.75, ease: "power3.inOut" }, at)
          .fromTo(media[i], { scale: 1.28, yPercent: 8 }, { scale: 1.06, yPercent: 0, duration: STEP + HOLD, ease: "power2.out" }, at)
          .to(media[i - 1], { scale: 1.16, yPercent: -10, duration: STEP * 0.75, ease: "power2.in" }, at)
          .fromTo(dims[i - 1], { opacity: 0 }, { opacity: 0.85, duration: STEP * 0.75, ease: "power2.in" }, at);
      }
      tl.to({}, { duration: HOLD });

      // keep posters in place until the first frame decodes
      videos.forEach((v) => (v.playbackRate = 1));
      ScrollTrigger.refresh();
    }, root);
    return () => ctx.revert();
  }, []);

  return (
    <section id="incursion" ref={root} className="inc">
      <header className="inc__head">
        <p className="inc__kicker t-tech">II · Incursion</p>
        <h2 className="inc__heading t-display">
          When worlds collide, <em>gods choose sides</em>
        </h2>
      </header>

      <div ref={reel} className="inc__reel">
        {CARDS.map((c, i) => (
          <article key={c.id} className="inc__card" style={{ zIndex: i + 1 }}>
            <div className="inc__media">
              <video src={`/media/card-${c.id}.mp4`} poster={`/media/card-${c.id}.webp`} muted loop playsInline preload="auto" />
            </div>
            <div className="inc__dim" aria-hidden />
            <span className="inc__tag t-tech">
              <b>{String(i + 1).padStart(2, "0")}</b> {c.label}
            </span>
          </article>
        ))}

        <div className="inc__hud t-tech" aria-hidden>
          <span>
            <span ref={count}>01</span> / {String(CARDS.length).padStart(2, "0")}
          </span>
          <div className="inc__rail">
            <div ref={bar} className="inc__bar" />
          </div>
        </div>
      </div>
    </section>
  );
}
