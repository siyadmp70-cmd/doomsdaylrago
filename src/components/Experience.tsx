"use client";

import { useEffect, useState } from "react";
import Lenis from "lenis";
import { gsap, ScrollTrigger, scroller } from "@/lib/motion";
import Cursor from "./Cursor";
import Loader from "./Loader";
import Nav from "./Nav";
import Hero from "./Hero";
import Incursion from "./Incursion";
import Stand from "./Stand";
import Kneel from "./Kneel";
import Finale from "./Finale";
import Trailer from "./Trailer";

type Phase = "loading" | "revealing" | "ready";

export default function Experience() {
  const [phase, setPhase] = useState<Phase>("loading");
  const [trailer, setTrailer] = useState(false);

  useEffect(() => {
    history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    const lenis = new Lenis({ lerp: 0.085, anchors: true, wheelMultiplier: 0.9 });
    scroller.lenis = lenis;
    lenis.stop();
    lenis.on("scroll", ScrollTrigger.update);
    const raf = (t: number) => lenis.raf(t * 1000);
    gsap.ticker.add(raf);
    gsap.ticker.lagSmoothing(0);
    return () => {
      gsap.ticker.remove(raf);
      lenis.destroy();
      scroller.lenis = null;
    };
  }, []);

  useEffect(() => {
    if (phase === "ready") {
      scroller.lenis?.start();
      ScrollTrigger.refresh();
    }
  }, [phase]);

  return (
    <>
      <Cursor />
      <div className="grain" aria-hidden />
      {phase !== "ready" && <Loader onReveal={() => setPhase("revealing")} onDone={() => setPhase("ready")} />}
      <Nav show={phase !== "loading"} />
      <main>
        <Hero start={phase !== "loading"} />
        <Incursion />
        <Stand />
        <Kneel />
        <Finale onTrailer={() => setTrailer(true)} />
      </main>
      <Trailer open={trailer} onClose={() => setTrailer(false)} />
    </>
  );
}
