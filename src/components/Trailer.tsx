"use client";

import { useEffect, useRef } from "react";
import { gsap, scroller } from "@/lib/motion";

/* Marvel Entertainment's official upload, via YouTube's privacy-enhanced domain */
const TRAILER = "https://www.youtube-nocookie.com/embed/Wb8Tq_HD4E8?autoplay=1&rel=0&modestbranding=1&playsinline=1";

export default function Trailer({ open, onClose }: { open: boolean; onClose: () => void }) {
  const root = useRef<HTMLDivElement>(null);
  const frame = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    const v = video.current!;
    if (open) {
      scroller.lenis?.stop();
      gsap
        .timeline()
        .to(root.current, { autoAlpha: 1, duration: 0.5 })
        .to(frame.current, { clipPath: "inset(0% 0 0% 0)", duration: 1.1, ease: "expo.inOut" }, 0.1)
        .add(() => {
          v.src = TRAILER;
        }, 0.6);
    } else {
      // unloading the embed is what stops playback
      if (v.src !== "about:blank") v.src = "about:blank";
      gsap
        .timeline({ onComplete: () => scroller.lenis?.start() })
        .to(frame.current, { clipPath: "inset(50% 0 50% 0)", duration: 0.7, ease: "expo.in" })
        .to(root.current, { autoAlpha: 0, duration: 0.4 });
    }
  }, [open]);

  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  return (
    <div ref={root} className="modal" role="dialog" aria-modal="true" aria-label="Trailer" onClick={onClose}>
      <button className="modal__close t-tech" onClick={onClose}>
        Close <span aria-hidden>✕</span>
      </button>
      <div ref={frame} className="modal__frame" onClick={(e) => e.stopPropagation()}>
        <iframe
          ref={video}
          src="about:blank"
          title="Avengers: Doomsday | Final Trailer"
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </div>
    </div>
  );
}
