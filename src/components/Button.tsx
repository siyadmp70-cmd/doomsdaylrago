"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { gsap } from "@/lib/motion";

type Props = {
  children: string;
  href?: string;
  onClick?: () => void;
  variant?: "primary" | "ghost";
  size?: "md" | "sm";
  icon?: "arrow" | "play";
  external?: boolean;
};

const Icon = ({ kind }: { kind: "arrow" | "play" }): ReactNode =>
  kind === "play" ? (
    <svg viewBox="0 0 14 14" fill="currentColor" aria-hidden>
      <path d="M4 2v10l8-5z" />
    </svg>
  ) : (
    <svg viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.4" aria-hidden>
      <path d="M1.5 7h10.5M8 3l4 4-4 4" />
    </svg>
  );

/**
 * A slanted armour plate (same angle as the DOOMSDAY wordmark) plus a
 * separate icon cell. Hover: the label rolls, a light sweep crosses the
 * plate and the icon exits right and re-enters from the left. Magnetic.
 */
export default function Button({
  children,
  href,
  onClick,
  variant = "primary",
  size = "md",
  icon = "arrow",
  external,
}: Props) {
  const ref = useRef<HTMLAnchorElement & HTMLButtonElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || !window.matchMedia("(pointer: fine)").matches) return;
    const xTo = gsap.quickTo(el, "x", { duration: 0.7, ease: "power3.out" });
    const yTo = gsap.quickTo(el, "y", { duration: 0.7, ease: "power3.out" });
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      xTo((e.clientX - (r.left + r.width / 2)) * 0.18);
      yTo((e.clientY - (r.top + r.height / 2)) * 0.32);
    };
    const leave = () => {
      xTo(0);
      yTo(0);
    };
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  const cls = `btn btn--${variant}${size === "sm" ? " btn--sm" : ""}`;
  const inner = (
    <>
      <span className="btn__plate">
        <span className="btn__sweep" aria-hidden />
        <span className="btn__roll">
          <span>{children}</span>
          <span aria-hidden>{children}</span>
        </span>
      </span>
      <span className="btn__cell">
        <span className="btn__icon">
          <Icon kind={icon} />
          <Icon kind={icon} />
        </span>
      </span>
    </>
  );

  if (href) {
    return (
      <a
        ref={ref}
        className={cls}
        href={href}
        aria-label={children}
        data-cursor-link
        {...(external ? { target: "_blank", rel: "noreferrer" } : {})}
      >
        {inner}
      </a>
    );
  }
  return (
    <button ref={ref} className={cls} onClick={onClick} aria-label={children} data-cursor-link type="button">
      {inner}
    </button>
  );
}
