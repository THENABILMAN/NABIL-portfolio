"use client";

import { useEffect, useRef, type ReactNode } from "react";

/** The hero section. With a mouse, its sky and mountain shift a few pixels against each other (see globals.css). */
export default function Drift({ className, children }: { className: string; children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);

  // The star's glow loops forever; off screen it is paused, so the page can stop drawing frames.
  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => section.toggleAttribute("data-away", !entry.isIntersecting));
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const section = ref.current;
    if (!section) return;
    if (!matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;
    const onPointer = (event: PointerEvent) => {
      section.style.setProperty("--drift-x", (event.clientX / innerWidth - 0.5).toFixed(3));
      section.style.setProperty("--drift-y", (event.clientY / innerHeight - 0.5).toFixed(3));
    };
    section.addEventListener("pointermove", onPointer, { passive: true });
    return () => section.removeEventListener("pointermove", onPointer);
  }, []);

  return (
    <section ref={ref} id="top" className={className}>
      {children}
    </section>
  );
}
