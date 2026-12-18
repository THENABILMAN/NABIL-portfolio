"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import { getRenderer, type Pose } from "@/lib/chrome/renderer";
import { SCENES, type ChromeObject } from "@/lib/chrome/shader";

/**
 * Gaps between frames in ms, averaged over 30 frames. Above SLOW (under about 30 a second) the picture gets
 * smaller; under FAST it grows back, which a 60 Hz screen (16.7) always allows, so a slow patch never leaves it
 * blurry for good. Above STOP at the smallest size, the poster stays.
 * The gap is the only signal: the GPU works after the frame is handed over, so timing the draw call says nothing.
 */
const SLOW = 34;
const FAST = 24;
const STOP = 42;
const MAX_PIXELS = 1_700_000;

const ease = (dt: number, time: number) => 1 - Math.exp(-dt / time);

/**
 * A chrome object. Everyone gets the still poster; on a computer with a mouse and a GPU a live
 * version takes over, turns with the pointer and the scroll, then settles and stops drawing.
 * Touch screens, reduced motion and slow machines keep the poster.
 */
export default function Chrome({
  object,
  className = "",
  sizes,
  priority = false,
  active = false,
}: {
  object: ChromeObject;
  className?: string;
  sizes: string;
  priority?: boolean;
  /** Keeps the object moving, e.g. while the agent is answering. */
  active?: boolean;
}) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const activeRef = useRef(active);
  const wakeRef = useRef<() => void>(() => {});
  const [live, setLive] = useState(false);
  const { width, height } = SCENES[object];

  useEffect(() => {
    activeRef.current = active;
    wakeRef.current();
  }, [active]);

  useEffect(() => {
    const box = boxRef.current;
    const canvas = canvasRef.current;
    if (!box || !canvas) return;
    if (!matchMedia("(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)").matches) return;

    const context = canvas.getContext("2d");
    let program: Awaited<ReturnType<ReturnType<typeof getRenderer>["load"]>> | null = null;
    let renderer: ReturnType<typeof getRenderer> | null = null;
    let stopped = false;
    let loading = false;
    let visible = false;
    let frame = 0;
    let last = 0;
    let started = 0;
    let scale = 1;
    let frames = 0;
    let spent = 0;
    let energy = 0;
    const pose: Pose = { yaw: 0, pitch: 0, amp: 0, ripple: 0, time: 0 };
    const target = { yaw: 0, pitch: 0 };
    const pointer = { x: 0, y: 0, seen: false };

    const giveUp = () => {
      stopped = true;
      cancelAnimationFrame(frame);
      setLive(false);
    };

    const paint = (sharp: boolean) => {
      if (!renderer || !program || !context) return;
      if (renderer.lost) return giveUp();
      const wide = box.clientWidth;
      const tall = box.clientHeight;
      if (!wide || !tall) return;
      // At rest, twice the screen's pixels, so the browser's downscale smooths the edges.
      const density = sharp ? Math.min(devicePixelRatio * 2, 3) : Math.min(devicePixelRatio, 1.5) * scale;
      const limit = Math.sqrt((MAX_PIXELS * (sharp ? 3 : 1)) / (wide * tall));
      const k = Math.min(density, limit);
      const w = Math.max(1, Math.round(wide * k));
      const h = Math.max(1, Math.round(tall * k));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
      } else {
        context.clearRect(0, 0, w, h);
      }
      renderer.draw(object, program, w, h, pose);
      context.drawImage(renderer.canvas, 0, renderer.canvas.height - h, w, h, 0, 0, w, h);
    };

    const tick = (now: number) => {
      frame = 0;
      if (stopped || !visible || !program) return;
      const delta = last ? now - last : 16;
      last = now;
      const dt = Math.min(delta, 50);

      // Ignore the first frames and long gaps, which are not drawing time.
      if (delta < 200 && ++frames > 8) {
        spent += delta;
        if (frames === 38) {
          const gap = spent / 30;
          if (gap > STOP && scale < 0.55) return giveUp();
          if (gap > SLOW && scale >= 0.55) scale *= 0.75;
          else if (gap < FAST && scale < 1) scale = Math.min(1, scale / 0.75);
          frames = 8;
          spent = 0;
        }
      }

      if (activeRef.current) energy = 1;
      energy *= Math.exp(-dt / 1400);
      // A short ring on arrival, like a struck bell.
      const age = (now - started) / 1000;
      const ring = age < 3 ? Math.sin(age * 4.2) * Math.exp(-age * 1.5) * 0.5 : 0;
      pose.yaw += (target.yaw + ring - pose.yaw) * ease(dt, 160);
      pose.pitch += (target.pitch - pose.pitch) * ease(dt, 160);
      pose.amp += ((energy > 0.04 ? Math.min(1, energy * 1.6) : 0) - pose.amp) * ease(dt, 260);
      pose.ripple += ((energy > 0.04 ? energy * 0.6 : 0) - pose.ripple) * ease(dt, 200);
      pose.time += dt / 1000;

      const moving =
        age < 3 ||
        energy > 0.04 ||
        pose.amp > 0.004 ||
        Math.abs(target.yaw - pose.yaw) + Math.abs(target.pitch - pose.pitch) > 0.002;
      if (moving) {
        paint(false);
        frame = requestAnimationFrame(tick);
      } else {
        pose.amp = pose.ripple = 0;
        last = 0;
        paint(true);
      }
    };

    const wake = () => {
      if (!frame && visible && program && !stopped) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    };
    wakeRef.current = wake;

    const aim = () => {
      const rect = box.getBoundingClientRect();
      const middle = (rect.top + rect.height / 2) / innerHeight - 0.5;
      target.yaw = middle * -0.9;
      target.pitch = 0;
      if (pointer.seen) {
        target.yaw += ((pointer.x - rect.left - rect.width / 2) / innerWidth) * 0.75;
        target.pitch += ((pointer.y - rect.top - rect.height / 2) / innerHeight) * 0.45;
      }
      wake();
    };

    const onPointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse" || !visible) return;
      if (pointer.seen) {
        const moved = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
        energy = Math.min(1, energy + moved / 900);
      }
      pointer.x = event.clientX;
      pointer.y = event.clientY;
      pointer.seen = true;
      aim();
    };
    const onScroll = () => visible && aim();
    const onResize = () => {
      if (visible && program && !frame) paint(true);
    };

    const load = async () => {
      loading = true;
      try {
        renderer = getRenderer();
        const loaded = await renderer.load(object);
        if (stopped) return;
        program = loaded;
        started = performance.now();
        paint(false);
        setLive(true);
        aim();
      } catch (error) {
        if (process.env.NODE_ENV === "development") console.warn("Chrome poster kept:", error);
        giveUp();
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (!visible) {
          cancelAnimationFrame(frame);
          frame = 0;
        } else if (program) {
          aim();
        } else if (!loading) {
          // Let the page finish arriving before compiling anything.
          if (document.readyState === "complete") void load();
          else addEventListener("load", () => void load(), { once: true });
          loading = true;
        }
      },
      { rootMargin: "120px" }
    );
    observer.observe(box);
    addEventListener("pointermove", onPointer, { passive: true });
    addEventListener("scroll", onScroll, { passive: true });
    addEventListener("resize", onResize);
    return () => {
      stopped = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      removeEventListener("pointermove", onPointer);
      removeEventListener("scroll", onScroll);
      removeEventListener("resize", onResize);
    };
  }, [object]);

  return (
    <div
      ref={boxRef}
      aria-hidden="true"
      data-live={live || undefined}
      className={`pointer-events-none relative select-none ${className}`}
      style={{ aspectRatio: `${width} / ${height}` }}
    >
      <Image
        src={`/chrome/${object}.webp`}
        alt=""
        width={width * 1.5}
        height={height * 1.5}
        sizes={sizes}
        priority={priority}
        draggable={false}
        className={`absolute inset-0 h-full w-full ${live ? "opacity-0" : ""}`}
      />
      <canvas ref={canvasRef} className={`absolute inset-0 h-full w-full ${live ? "" : "opacity-0"}`} />
    </div>
  );
}
