"use client";

import { useEffect, useRef } from "react";
import { gsap, ScrollTrigger, SplitText, scramble, scroller } from "@/lib/motion";
import SplitFace, { STRIKE_EVENT } from "./SplitFace";
import Hall from "./Hall";
import Button from "./Button";

/* eslint-disable react-hooks/immutability -- the canvas backing store is sized imperatively */
/** Slow embers rising through the hall: green sparks with the odd gold one. */
function useEmbers(canvas: React.RefObject<HTMLCanvasElement | null>) {
  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext("2d")!;
    let w = 0,
      h = 0;
    const dpr = Math.min(window.devicePixelRatio, 2);
    const resize = () => {
      w = c.clientWidth;
      h = c.clientHeight;
      c.width = w * dpr;
      c.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);
    const make = (initial = false) => ({
      x: Math.random() * w,
      y: initial ? Math.random() * h : h + 10,
      r: Math.random() * 1.6 + 0.4,
      v: Math.random() * 0.45 + 0.15,
      s: Math.random() * 2 * Math.PI,
      gold: Math.random() < 0.18,
      life: Math.random() * 0.6 + 0.4,
    });
    const ps = Array.from({ length: 70 }, () => make(true));
    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(c);
    const tick = () => {
      if (!visible) return;
      ctx.clearRect(0, 0, w, h);
      for (const p of ps) {
        p.y -= p.v;
        p.s += 0.01;
        p.x += Math.sin(p.s) * 0.3;
        if (p.y < -10) Object.assign(p, make());
        const fade = Math.min(1, p.y / (h * 0.5)) * p.life;
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        const col = p.gold ? "200,162,74" : "57,255,136";
        g.addColorStop(0, `rgba(${col},${0.9 * fade})`);
        g.addColorStop(1, `rgba(${col},0)`);
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      window.removeEventListener("resize", resize);
    };
  }, [canvas]);
}

/* eslint-enable react-hooks/immutability */

export default function Hero({ start }: { start: boolean }) {
  const root = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const bg = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const embers = useRef<HTMLCanvasElement>(null);
  const light = useRef<HTMLDivElement>(null);
  useEmbers(embers);

  // initial hidden state + scroll-away + mouse parallax
  useEffect(() => {
    const ctx = gsap.context(() => {
      gsap.set(stage.current, { scale: 1.22, filter: "brightness(0.15)" });
      gsap.set("[data-hero-fade]", { autoAlpha: 0, y: 24 });
      gsap.set(".hero__kicker", { autoAlpha: 0 });

      // scroll out: the hero holds while the camera pushes into the mask,
      // the wordmark tears apart and the hall falls into darkness
      gsap
        .timeline({
          scrollTrigger: { trigger: root.current, start: "top top", end: "+=110%", scrub: 1, pin: true, anticipatePin: 1 },
        })
        .fromTo(".hero__ui", { autoAlpha: 1, y: 0 }, { autoAlpha: 0, y: 40, ease: "power2.in", duration: 0.3 }, 0)
        .fromTo(".hero__head", { autoAlpha: 1, scale: 1, yPercent: 0 }, { autoAlpha: 0, scale: 1.18, yPercent: -20, ease: "power2.in", duration: 0.6 }, 0)
        .fromTo(title.current, { letterSpacing: "0.05em" }, { letterSpacing: "0.3em", ease: "power2.in", duration: 0.6 }, 0)
        .fromTo(".hero__t--l", { xPercent: 0 }, { xPercent: -40, ease: "power2.in", duration: 0.6 }, 0)
        .fromTo(".hero__t--r", { xPercent: 0 }, { xPercent: 40, ease: "power2.in", duration: 0.6 }, 0)
        .fromTo(bg.current, { scale: 1 }, { scale: 1.16, ease: "none", duration: 1 }, 0)
        .fromTo(".hero__portrait", { scale: 1 }, { scale: 2.4, transformOrigin: "50% 30%", ease: "power2.in", duration: 1 }, 0)
        .fromTo(".hero__shade", { opacity: 0 }, { opacity: 1, ease: "power1.in", duration: 0.4 }, 0.6);
    }, root);

    // cursor parallax: background drifts against the hand, title with it
    const bx = gsap.quickTo(bg.current, "x", { duration: 1.4, ease: "power3.out" });
    const by = gsap.quickTo(bg.current, "y", { duration: 1.4, ease: "power3.out" });
    const tx = gsap.quickTo(title.current, "x", { duration: 1.6, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      light.current?.style.setProperty("--mx", `${e.clientX}px`);
      light.current?.style.setProperty("--my", `${e.clientY}px`);
      bx(nx * -14);
      by(ny * -8);
      tx(nx * 18);
    };
    window.addEventListener("pointermove", move);
    return () => {
      window.removeEventListener("pointermove", move);
      ctx.revert();
    };
  }, []);

  // every lightning strike: the hall flashes, the frame jolts, the title stutters
  useEffect(() => {
    const onStrike = (e: Event) => {
      const p = (e as CustomEvent<number>).detail ?? 1;
      gsap.fromTo(".hero__flash", { opacity: 0.9 * p }, { opacity: 0, duration: 0.5 + p * 0.5, ease: "power2.out", overwrite: true });
      gsap.fromTo(
        stage.current,
        { x: 0, y: 0 },
        {
          keyframes: [
            { x: -9 * p, y: 5 * p },
            { x: 7 * p, y: -4 * p },
            { x: -3 * p, y: 2 * p },
            { x: 0, y: 0 },
          ],
          duration: 0.32,
          ease: "none",
          overwrite: "auto",
        }
      );
      gsap.fromTo(title.current, { opacity: 0.35 }, { opacity: 1, duration: 0.45, ease: "steps(4)" });
    };
    window.addEventListener(STRIKE_EVENT, onStrike);
    return () => window.removeEventListener(STRIKE_EVENT, onStrike);
  }, []);

  // entrance, fired as the loader curtain lifts
  useEffect(() => {
    if (!start) return;
    const ctx = gsap.context(() => {
      const split = SplitText.create(title.current, { type: "chars", charsClass: "char" });
      const tl = gsap.timeline();
      tl.to(stage.current, { scale: 1, duration: 3, ease: "expo.out" }, 0)
        .to(stage.current, { filter: "brightness(1)", duration: 1.8, ease: "power2.out" }, 0.78)
        .set(stage.current, { clearProps: "filter" })
        .from(
          split.chars,
          {
            yPercent: 110,
            rotateX: -80,
            autoAlpha: 0,
            filter: "blur(12px)",
            transformOrigin: "50% 100%",
            duration: 1.6,
            ease: "expo.out",
            stagger: { each: 0.07, from: "center" },
          },
          0.85
        )
        .to(".hero__kicker", { autoAlpha: 1, duration: 0.6 }, 1.3)
        .add(() => {
          root.current?.querySelectorAll<HTMLElement>("[data-scramble]").forEach((el, i) => {
            gsap.delayedCall(i * 0.12, () => scramble(el, undefined, 0.9));
          });
        }, 1.3)
        .to("[data-hero-fade]", { autoAlpha: 1, y: 0, duration: 1.2, ease: "expo.out", stagger: 0.08 }, 1.8);
      ScrollTrigger.refresh();
    }, root);
    return () => ctx.revert();
  }, [start]);

  return (
    <section id="mask" ref={root} className="hero">
      <div ref={stage} className="hero__stage">
        <div ref={bg} className="hero__bg">
          <Hall />
        </div>
        <div className="hero__fog" />
        <canvas ref={embers} className="hero__embers" />
        <div ref={light} className="hero__light" />
        <div className="hero__vignette" />

        <div className="hero__head">
          <h1 ref={title} className="hero__title t-logo chrome-text" aria-label="Doomsday">
            <span className="hero__t hero__t--l" aria-hidden>
              Doom
            </span>
            <span className="hero__t hero__t--r" aria-hidden>
              sday
            </span>
          </h1>
        </div>

        <SplitFace start={start} />
        <div className="hero__flash" aria-hidden />
      </div>

      <div className="hero__ui">
      <p className="hero__kicker t-tech">
        <span data-scramble>Avengers · Now in theaters</span>
      </p>
      <aside className="hero__side hero__side--left">
        <p className="hero__index t-tech" data-hero-fade>
          <span>I · The Mask</span>
        </p>
        <p className="hero__lede" data-hero-fade>
          The multiverse is collapsing. One man has already chosen what survives.
          <b> Victor von Doom</b> wears iron so no one sees the face beneath.
        </p>
        <div data-hero-fade>
          <Button
            variant="ghost"
            icon="arrow"
            onClick={() => scroller.lenis?.scrollTo("#incursion", { duration: 2 })}
          >
            Enter the incursion
          </Button>
        </div>
      </aside>

      <aside className="hero__side hero__side--right">
        <p className="hero__index t-tech" data-hero-fade>
          <span>Release</span>
        </p>
        <p className="hero__date" data-hero-fade>
          12<span>.</span>18<span>.</span>26
        </p>
        <ul className="hero__meta t-tech" data-hero-fade>
          <li>
            <span>Directors</span>
            <span>The Russos</span>
          </li>
          <li>
            <span>Format</span>
            <span>Infinity Vision</span>
          </li>
          <li>
            <span>Phase</span>
            <span>VI</span>
          </li>
        </ul>
      </aside>

      <p className="hero__hint t-tech" data-hero-fade>
        <i aria-hidden /> Move your cursor · Doom is watching
      </p>
      <p className="hero__scroll t-tech" data-hero-fade>
        Scroll
      </p>
      </div>
      <div className="hero__shade" aria-hidden />
    </section>
  );
}
