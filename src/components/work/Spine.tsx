"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import Picture from "next/image";
import Link from "next/link";
import type { ChromeObject } from "@/lib/chrome/shader";
import { Backbone } from "@/lib/spine/backbone";
import { Dust } from "@/lib/spine/dust";
import { measure, roots } from "@/lib/spine/layout";
import { drawNetwork, TILE } from "@/lib/spine/network";

export interface SpineItem {
  n: string;
  name: string;
  line: string;
  href: string;
  go: string;
  object: ChromeObject;
  /** Pictures from the case study, fanned out beside the column while this project is at the front. */
  shots?: { src: string; width: number; height: number }[];
  /** Written huge behind the column while this project is at the front. */
  ghost?: string;
}

/** Where each of up to three pictures sits in the fan: left and top as % of the fan, width %, tilt. */
const FAN = [
  { left: 0, top: 0, width: 62, rotate: -6, turn: 20 },
  { left: 26, top: 9, width: 70, rotate: 3, turn: 16 },
  { left: 54, top: 40, width: 46, rotate: 8, turn: 12 },
];

const TURN = (120 * Math.PI) / 180;
const FRONT = (40 * Math.PI) / 180;
const MEDIA = "(hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference) and (min-width: 1024px)";

interface Placed {
  x: number;
  y: number;
  size: number;
  z: number;
  /** 1 facing the viewer, 0 behind the spine. */
  facing: number;
}

/** WebGL 2, checked without keeping the context the check makes. */
function hasWebGL2() {
  const gl = document.createElement("canvas").getContext("webgl2");
  gl?.getExtension("WEBGL_lose_context")?.loseContext();
  return !!gl;
}

/**
 * The Work section as a scene: a 3D chrome backbone rises out of the mist under the observatory, runs down the
 * middle of the pinned scene with each project as a chrome object spiralling round it, and ends at the top of
 * the next section in roots that become a network down the rest of the page. Every object is a link; the
 * pointer tears it into dust. Touch screens, small screens, reduced motion and browsers without WebGL 2 get
 * `children`, the plain layout.
 */
export default function Spine({
  items,
  heading,
  lede,
  children,
}: {
  items: SpineItem[];
  heading: string;
  lede: string;
  children: ReactNode;
}) {
  const [on, setOn] = useState(false);
  const runwayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const columnRef = useRef<HTMLDivElement>(null);
  const networkRef = useRef<HTMLDivElement>(null);
  const introRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const fanRefs = useRef<(HTMLDivElement | null)[]>([]);
  const ghostRefs = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const media = matchMedia(MEDIA);
    const update = () => setOn(media.matches && hasWebGL2());
    update();
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    if (!on) return;
    const runway = runwayRef.current!;
    const stage = stageRef.current!;
    const canvas = canvasRef.current!;
    const network = networkRef.current!;
    const ctx = canvas.getContext("2d")!;
    const back = backRef.current!.getContext("2d")!;
    let backbone: Backbone;
    try {
      backbone = new Backbone();
    } catch (error) {
      // No WebGL 2 after all, or the shader would not compile: the plain layout instead.
      if (process.env.NODE_ENV !== "production") console.error(error);
      setOn(false);
      return;
    }
    document.documentElement.classList.add("has-spine");
    const dust: (Dust | null)[] = items.map(() => null);
    let placed: Placed[] = [];
    let W = 0;
    let H = 0;
    let unit = 1;
    let dpr = 1;
    let frame = 0;
    let last = 0;
    let cancelled = false;
    const pointer = { x: 0, y: 0, seen: false };

    items.forEach((item, i) => {
      const image = new Image();
      image.decoding = "async";
      image.onload = () => {
        if (cancelled) return;
        dust[i] = new Dust(image);
        shown = "";
        wake();
      };
      image.src = `/chrome/${item.object}.webp`;
    });

    const resize = () => {
      dpr = Math.min(devicePixelRatio || 1, 2);
      W = stage.clientWidth;
      H = stage.clientHeight;
      unit = Math.min(1.3, Math.max(0.7, H / 900));
      for (const c of [canvas, back.canvas]) {
        c.width = Math.round(W * dpr);
        c.height = Math.round(H * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      back.setTransform(dpr, 0, 0, dpr, 0, 0);
      shown = "";
      wake();
    };

    // Where the column runs depends on the page around it. The network is redrawn only when that changes.
    let drawn = "";
    let built = "";
    const relayout = () => {
      const l = measure(runway);
      if (!l) return;
      const shape = [l.W, l.H, l.mist, l.pinTop, l.foot, devicePixelRatio].map((n) => n.toFixed(1)).join();
      if (shape !== built) {
        built = shape;
        backbone.build(l, columnRef.current!, l.pinTop, scrollY);
      }
      const height = Math.max(0, l.end - l.foot);
      const key = [l.W, l.H, l.foot, height].map(Math.round).join();
      if (key !== drawn) {
        drawn = key;
        network.style.top = `${l.foot - l.pinTop}px`;
        network.style.height = `${height}px`;
        const count = Math.ceil(height / TILE);
        while (network.children.length > count) network.lastChild!.remove();
        while (network.children.length < count) {
          const image = network.appendChild(document.createElement("img"));
          image.alt = "";
          image.decoding = "async";
        }
        const tiles = [...network.children] as HTMLImageElement[];
        tiles.forEach((tile, t) => {
          tile.style.cssText = `position:absolute;left:0;top:${t * TILE}px;width:${l.W}px;height:${Math.min(TILE, height - t * TILE)}px`;
        });
        const seeds = roots(l).map((r) => ({ x: r.c[0], y: r.c[1] - l.foot, angle: r.angle }));
        drawNetwork(tiles, l.W, height, seeds, l.unit);
      }
      wake();
    };

    const progress = () => {
      const rect = runway.getBoundingClientRect();
      const travel = rect.height - innerHeight;
      return travel > 0 ? Math.min(1, Math.max(0, -rect.top / travel)) : 0;
    };

    // What the stage last showed, so frames that would draw the same thing are skipped.
    let shown = "";
    const written: string[] = [];
    const write = (i: number, value: string, apply: () => void) => {
      if (written[i] !== value) {
        written[i] = value;
        apply();
      }
    };

    const draw = (dt: number) => {
      const box = stage.getBoundingClientRect();
      const onScreen = box.bottom > 0 && box.top < innerHeight;
      const phase = progress() * (items.length - 1);
      let moving = false;
      for (const d of dust) if (d?.step(dt)) moving = true;
      // Off screen, or the same picture as last frame: nothing to do.
      const state = onScreen ? `${phase.toFixed(4)},${W},${H},${dust.filter(Boolean).length}` : "off";
      if (state === shown && !moving) return false;
      const was = shown;
      shown = state;
      if (!onScreen) {
        if (was !== "off") {
          ctx.clearRect(0, 0, W, H);
          back.clearRect(0, 0, W, H);
        }
        return false;
      }
      const CX = W / 2;
      const R = Math.min(380 * unit, W * 0.27);
      const STEP = 520 * unit;
      const P = 1300 * unit;
      const phi = FRONT - phase * TURN;

      placed = items.map((_, i) => {
        const th = i * TURN + phi;
        const z = Math.cos(th) * R;
        const s = P / (P - z);
        const y = H * 0.44 - phase * STEP + i * STEP;
        return {
          x: CX + Math.sin(th) * R * s,
          y: H / 2 + (y - H / 2) * s,
          size: 420 * unit * s,
          z,
          facing: (Math.cos(th) + 1) / 2,
        };
      });
      const near = (p: Placed) => p.y > -p.size && p.y < H + p.size;

      // Objects behind the column go on the layer under it, out of focus; the ones in front on the layer over it.
      ctx.clearRect(0, 0, W, H);
      back.clearRect(0, 0, W, H);
      placed.forEach((p, i) => {
        const d = dust[i];
        if (!d || !near(p)) return;
        const c = p.z <= 0 ? back : ctx;
        c.globalAlpha = 0.35 + 0.65 * p.facing;
        if (p.z <= 0) c.drawImage(d.blurred(), p.x - p.size / 2, p.y - p.size / 2, p.size, p.size);
        else d.draw(c, p.x - p.size / 2, p.y - p.size / 2, p.size);
        c.globalAlpha = 1;
      });

      // Each link sits over its object, with the label under it, so object and label are one button. The link
      // keeps one size and is scaled, and its label scaled back, so moving it never changes the page's layout.
      const base = 420 * unit;
      placed.forEach((p, i) => {
        const link = linkRefs.current[i];
        const label = link?.firstElementChild as HTMLElement | null;
        if (!link || !label) return;
        const on = p.facing > 0.55 && near(p);
        const k = p.size / base;
        const side = p.x > CX ? "right" : "left";
        // The label fades while its object crosses in front of the column, where the text would sit on the chrome.
        const clear = Math.min(1, Math.max(0, (Math.abs(p.x - CX) - 70 * unit) / (90 * unit)));
        const opacity = on ? (Math.min(1, (p.facing - 0.55) * 3) * clear).toFixed(2) : "0";
        const move = `translate(${(p.x - p.size / 2).toFixed(1)}px, ${(p.y - p.size / 2).toFixed(1)}px) scale(${k.toFixed(4)})`;
        write(i * 4, `${base}`, () => {
          link.style.width = link.style.height = `${base}px`;
          link.style.transformOrigin = "0 0";
        });
        write(i * 4 + 1, move, () => {
          link.style.transform = move;
          label.style.transform = `scale(${(1 / k).toFixed(4)})`;
        });
        write(i * 4 + 2, opacity, () => {
          link.style.opacity = opacity;
          link.style.pointerEvents = on ? "auto" : "none";
        });
        write(i * 4 + 3, side, () => {
          link.dataset.side = side;
          label.style.transformOrigin = side === "right" ? "0 0" : "100% 0";
        });
      });
      // The project at the front brings its pictures and its name; they slide on as it turns away.
      items.forEach((_, i) => {
        const away = phase - i;
        const near = 1 - Math.abs(away);
        const fan = fanRefs.current[i];
        if (fan) {
          const style = `${Math.min(1, Math.max(0, (near - 0.45) / 0.35)).toFixed(2)}|${(away * -160).toFixed(1)}`;
          write(1000 + i, style, () => {
            const [opacity, y] = style.split("|");
            fan.style.opacity = opacity;
            fan.style.transform = `translateY(${y}px)`;
          });
        }
        const ghost = ghostRefs.current[i];
        if (ghost) {
          const style = `${Math.min(1, Math.max(0, (near - 0.3) / 0.4)).toFixed(2)}|${(away * -30).toFixed(2)}`;
          write(2000 + i, style, () => {
            const [opacity, x] = style.split("|");
            ghost.style.opacity = opacity;
            ghost.style.transform = `translateX(${x}vw)`;
          });
        }
      });
      const intro = Math.max(0, 1 - phase * 2.5).toFixed(2);
      write(items.length * 4, intro, () => introRef.current && (introRef.current.style.opacity = intro));
      return moving;
    };

    const tick = (now: number) => {
      frame = 0;
      const dt = last ? Math.min(3, (now - last) / 16.7) : 1;
      last = now;
      if (draw(dt)) frame = requestAnimationFrame(tick);
      else last = 0;
    };
    function wake() {
      if (!frame && !cancelled) frame = requestAnimationFrame(tick);
    }


    const onPointer = (event: PointerEvent) => {
      const rect = stage.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (pointer.seen) {
        placed.forEach((p, i) => {
          const d = dust[i];
          if (!d || p.facing < 0.3) return;
          const half = p.size / 2;
          const inside = (px: number, py: number) => Math.abs(px - p.x) < half && Math.abs(py - p.y) < half;
          if (inside(x, y) || inside(pointer.x, pointer.y)) d.strike(p.x - half, p.y - half, p.size, pointer.x, pointer.y, x, y);
        });
        wake();
      }
      pointer.x = x;
      pointer.y = y;
      pointer.seen = true;
    };
    const onLeave = () => (pointer.seen = false);

    const resizer = new ResizeObserver(resize);
    resizer.observe(stage);
    // Anything that moves the sections around (fonts, an opened project, the window) moves the column.
    const pager = new ResizeObserver(relayout);
    pager.observe(document.body);
    addEventListener("scroll", wake, { passive: true });
    stage.addEventListener("pointermove", onPointer, { passive: true });
    stage.addEventListener("pointerleave", onLeave);
    resize();
    relayout();

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      resizer.disconnect();
      pager.disconnect();
      backbone.dispose();
      // The tiles are object URLs: let them go with the images.
      for (const host of [network, columnRef.current]) {
        for (const image of host?.querySelectorAll("img") ?? []) if (image.src.startsWith("blob:")) URL.revokeObjectURL(image.src);
        host?.replaceChildren();
      }
      document.documentElement.classList.remove("has-spine");
      removeEventListener("scroll", wake);
      stage.removeEventListener("pointermove", onPointer);
      stage.removeEventListener("pointerleave", onLeave);
    };
  }, [on, items]);

  /** Tabbing to a project scrolls it round to the front. */
  const bring = (i: number) => {
    // After the browser's own scroll to the focused link, which would otherwise win.
    setTimeout(() => {
      const runway = runwayRef.current;
      if (!runway) return;
      const top = runway.getBoundingClientRect().top + scrollY;
      const travel = runway.offsetHeight - innerHeight;
      scrollTo({ top: top + (travel * i) / (items.length - 1), behavior: "instant" });
    }, 0);
  };

  if (!on) return <>{children}</>;

  return (
    <div ref={runwayRef} className="relative" style={{ height: `${(items.length - 1) * 90 + 100}vh` }}>
      {/* The network hangs from the bottom of the scene down to the footer, behind the sections it passes. */}
      <div ref={networkRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0" />
      {/* Objects behind the backbone: pinned with the stage, under the backbone. */}
      <div aria-hidden="true" className="pointer-events-none sticky top-0 h-screen overflow-clip">
        {items.map(
          (item, i) =>
            item.ghost && (
              <div
                key={item.href}
                ref={(el) => {
                  ghostRefs.current[i] = el;
                }}
                style={{ fontSize: `min(19vw, ${(125 / item.ghost.length).toFixed(2)}vw)` }}
                className="spine-ghost absolute inset-x-0 bottom-[4vh] whitespace-nowrap text-center font-display font-extrabold uppercase leading-[0.8] tracking-[-0.04em] opacity-0"
              >
                {item.ghost}
              </div>
            )
        )}
        <canvas ref={backRef} className="absolute inset-0 h-full w-full" />
      </div>
      {/* The backbone, drawn once into tiles that are part of the page. It starts under the observatory, above this section. */}
      <div ref={columnRef} aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0" />
      {/* clip, not hidden: a hidden box can still be scrolled, and focusing a link inside would shift the scene. */}
      <div ref={stageRef} className="sticky top-0 -mt-[100vh] h-screen overflow-clip">
        <canvas ref={canvasRef} aria-hidden="true" className="absolute inset-0 h-full w-full" />
        {items.map(
          (item, i) =>
            !!item.shots?.length && (
              <div
                key={item.href}
                aria-hidden="true"
                ref={(el) => {
                  fanRefs.current[i] = el;
                }}
                className="pointer-events-none absolute bottom-[9vh] left-[3vw] aspect-[10/7] w-[min(33vw,500px)] opacity-0 [perspective:1200px]"
              >
                {item.shots.map((shot, k) => {
                  const at = FAN[k];
                  return (
                    <div
                      key={shot.src}
                      className="spine-plate absolute"
                      style={{
                        left: `${at.left}%`,
                        top: `${at.top}%`,
                        width: `${at.width}%`,
                        zIndex: k === 1 ? 2 : 1,
                        transform: `rotateY(${at.turn}deg) rotate(${at.rotate}deg)`,
                      }}
                    >
                      <Picture
                        src={shot.src}
                        alt=""
                        width={shot.width}
                        height={shot.height}
                        sizes="(min-width: 1024px) 24vw, 1px"
                        className="block aspect-[16/10] w-full rounded-[9px] object-cover object-top"
                      />
                    </div>
                  );
                })}
              </div>
            )
        )}
        <div ref={introRef} className="pointer-events-none absolute left-0 right-0 top-[16vh]">
          <div className="wrap">
            <h2 className="font-display text-[clamp(2rem,2.9vw,2.75rem)] font-bold leading-[1] tracking-[-0.03em] text-ink [text-wrap:balance] max-w-[13ch]">
              {heading}
            </h2>
            <p className="mt-4 max-w-[36ch] text-[17px] leading-[1.5] text-ink-2">{lede}</p>
          </div>
        </div>
        <ul>
          {items.map((item, i) => (
            <li key={item.href}>
              <Link
                href={item.href}
                ref={(el) => {
                  linkRefs.current[i] = el;
                }}
                onFocus={() => bring(i)}
                className="spine-link group absolute left-0 top-0 block opacity-0 outline-none"
              >
                <span className="spine-label absolute top-[95%] block w-[300px]">
                  <span className="block font-display text-[12px] font-bold tracking-[0.04em] text-red-ink">{item.n}</span>
                  <span className="mt-1.5 block font-display text-[34px] font-bold leading-[0.95] tracking-[-0.02em] text-ink">
                    {item.name}
                  </span>
                  <span className="mt-2 block text-[15px] leading-[1.4] text-ink-2">{item.line}</span>
                  <span className="mt-2.5 inline-block border-b-[1.5px] border-ink pb-0.5 font-display text-[12px] font-bold text-ink transition-colors duration-150 group-hover:border-red-ink group-hover:text-red-ink group-focus-visible:border-red-ink group-focus-visible:text-red-ink">
                    {item.go} <span aria-hidden="true">→</span>
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
