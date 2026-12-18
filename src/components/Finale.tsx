"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, SplitText, scramble } from "@/lib/motion";
import Button from "./Button";

export default function Finale({ onTrailer }: { onTrailer: () => void }) {
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    let off = () => {};
    const ctx = gsap.context(() => {
      const split = SplitText.create(".fin__title", { type: "lines,chars", mask: "lines", charsClass: "char" });
      const tl = gsap.timeline({
        paused: true,
        defaults: { ease: "expo.out" },
      });
      tl.from(split.chars, { yPercent: 120, duration: 1.4, stagger: 0.025 }, 0)
        .from(".fin__lede, .fin__actions, .fin__formats", { autoAlpha: 0, y: 24, duration: 1.2, stagger: 0.1 }, 0.4)
        .add(() => {
          const k = root.current?.querySelector<HTMLElement>("[data-scramble]");
          if (k) scramble(k, undefined, 1);
        }, 0);

      // the film plays each time you arrive; when it ends it holds on a
      // blurred still of its final frame instead of dropping to black
      const v = video.current!;
      let textShown = false;
      let held = false;
      let textCall: gsap.core.Tween | null = null;
      const hold = () => {
        if (held) return;
        held = true;
        v.pause();
        gsap.to(v, { opacity: 0, duration: 1.6, ease: "power2.inOut", overwrite: true });
        gsap.to(".fin__still", { scale: 1.04, duration: 3, ease: "power2.out", overwrite: true });
      };
      const onTime = () => {
        if (v.duration && v.currentTime >= v.duration - 0.2) hold();
      };
      v.addEventListener("timeupdate", onTime);
      v.addEventListener("ended", hold);
      off = () => {
        v.removeEventListener("timeupdate", onTime);
        v.removeEventListener("ended", hold);
        textCall?.kill();
      };
      const playFilm = () => {
        held = false;
        v.currentTime = 0;
        gsap.to(v, { opacity: 1, duration: 0.8, ease: "power2.out", overwrite: true });
        gsap.set(".fin__still", { scale: 1.1 });
        v.play().catch(() => {});
        // the copy lands once, after the trailer's own title card
        if (!textShown && !textCall) {
          textCall = gsap.delayedCall(5.2, () => {
            textShown = true;
            tl.play();
          });
        }
      };
      ScrollTrigger.create({
        trigger: root.current,
        start: "top 55%",
        end: "bottom top",
        onEnter: playFilm,
        onEnterBack: playFilm,
        onLeave: () => v.pause(),
        onLeaveBack: () => v.pause(),
      });
      // the title film rises slightly as you settle in
      gsap.fromTo(
        ".fin__media",
        { scale: 1.12 },
        { scale: 1, ease: "none", scrollTrigger: { trigger: root.current, start: "top bottom", end: "top top", scrub: true } }
      );
    }, root);
    return () => {
      off();
      ctx.revert();
    };
  }, []);

  return (
    <section id="doomsday" ref={root} className="fin">
      <div className="fin__media">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="fin__still" src="/media/title-end.webp" alt="" aria-hidden />
        <video ref={video} src="/media/title.mp4" poster="/media/title-poster.webp" muted playsInline preload="auto" />
      </div>

      <div className="fin__content">
        <p className="fin__kicker t-tech">
          <span data-scramble>V · Now in theaters</span>
        </p>
        <h2 className="fin__title t-display chrome-text">Doomsday is here</h2>
        <p className="fin__lede">
          Avengers, Fantastic Four and X-Men stand on the last world left. See it on the biggest screen you can find.
        </p>
        <div className="fin__actions">
          <Button href="https://www.fandango.com/search?q=avengers%20doomsday" external>
            Get tickets
          </Button>
          <Button variant="ghost" icon="play" onClick={onTrailer}>
            Watch the trailer
          </Button>
        </div>
        <ul className="fin__formats t-tech">
          <li>
            <span>Infinity Vision</span>
          </li>
          <li>IMAX</li>
          <li>Dolby Cinema</li>
          <li>RealD 3D</li>
        </ul>
      </div>

      <footer className="foot t-tech">
        <span>Fan concept · Not affiliated with Marvel Studios or Disney</span>
        <span>
          Designed &amp; built by{" "}
          <a href="https://www.instagram.com/buildwith.gautam/" target="_blank" rel="noreferrer">
            @buildwith.gautam
          </a>
        </span>
      </footer>
    </section>
  );
}
