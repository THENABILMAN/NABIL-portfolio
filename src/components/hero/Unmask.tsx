"use client";

import { useEffect, useRef } from "react";
import { MASKED, startHero, type Piece } from "./engine";

const WORD = "NABIL", SLICES = 6, STRIPS = 10;
let played = false;

const Aim = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} strokeWidth="1.2" strokeOpacity=".8">
    <circle r="7" />
    <path d="M-13 0H13M0-13V13" />
  </g>
);

/** One screen. The kit is the work: every piece on the figure opens something real. */
export default function Unmask({ pieces, tags, children }: { pieces: Piece[]; tags: { text: string; href: string }[]; children: React.ReactNode }) {
  const root = useRef<HTMLElement>(null);
  useEffect(() => {
    // The opening plays once, and never in the way of someone going straight to a section.
    const opening = !played && !location.hash && scrollY < 10;
    played = true;
    const hero = startHero(root.current!, WORD, pieces, opening);
    return hero.dispose;
  }, [pieces]);

  return (
    <section ref={root} id="top" className="hero" aria-label="Introduction" suppressHydrationWarning>
      <div className="tex contour" />
      <div className="frame">
        <svg className="chev chev-r" viewBox="0 0 1440 900" aria-hidden="true">
          <polygon points="560,-400 723,-400 1515,195 1352,195" />
        </svg>
        <svg className="chev chev-l" viewBox="0 0 1440 900" aria-hidden="true">
          <polygon points="-54,462 101,462 281,642 281,660 -60,926 -60,792 134,636" />
        </svg>
        <div className="wm" aria-hidden="true">
          <div className="band">{WORD}</div>
          {Array.from({ length: SLICES }, (_, i) => (
            <div key={i} className="band slice" style={{ clipPath: `inset(${((i / SLICES) * 100).toFixed(2)}% 0 ${(100 - ((i + 1) / SLICES) * 100).toFixed(2)}% 0)` }}>
              {WORD}
            </div>
          ))}
          <div className="glass g1 rv" />
          <div className="glass g2 rv">
            <span className="hatch" />
          </div>
        </div>
        <div className="model">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={MASKED} fetchPriority="high" alt="A drawing of Nabil in a black leather jacket, with a red-lit visor and a plated mask" />
          <canvas aria-hidden="true" />
        </div>
        <svg className="deco rv" viewBox="0 0 1440 900" aria-hidden="true" fill="none" stroke="#4D4A4E">
          <g className="tagline" strokeOpacity=".75">
            <path d="M403 411H447L520 524" />
            <path d="M430 465H452L492 556" />
          </g>
          <Aim x={265} y={83} />
          <Aim x={980} y={433} />
          <Aim x={1188} y={578} />
        </svg>
        <div className="tags">
          {tags.map((tag, i) => (
            <div key={tag.text} className={`tag-spot spot-${i}`}>
              <i className="brk brk-a rv" />
              <a className="tag-link" href={tag.href}>
                <span className="tag rv">{tag.text}</span>
              </a>
              <i className="brk brk-b rv" />
            </div>
          ))}
        </div>
      </div>

      <div className="card glass-card rv">{children}</div>
      <aside className="hint rv" aria-label="How to use this picture">
        <p>
          <span className="for-mouse">Hover to unmask / click a piece to view</span>
          <span className="for-touch">Swipe to unmask / tap a piece to view</span>
        </p>
        <p>
          <a href="#work">Scroll ↓</a>
        </p>
      </aside>

      <div className="tip" aria-hidden="true">
        <b />
        <span>
          Click to view<em>[work]</em>
        </span>
      </div>
      <div className="spec" role="dialog" aria-labelledby="spec-title">
        <button type="button" aria-label="Close">
          ×
        </button>
        <h2 id="spec-title"> </h2>
        <p />
        <ul />
        <a href="#work">Open</a>
      </div>

      <div className="loader" aria-hidden="true">
        {Array.from({ length: STRIPS }, (_, i) => (
          <div key={i} className="strip" style={{ top: `${(i / STRIPS) * 100}%`, height: `${100 / STRIPS + 0.2}%` }} />
        ))}
        <div className="word">
          {[...WORD].map((c, i) => (
            <span key={i} data-c={c}>
              {c}
            </span>
          ))}
        </div>
        <div className="bar" />
      </div>
      <noscript>
        <style>{".hero .loader{display:none}.hero .rv{opacity:1!important}"}</style>
      </noscript>
    </section>
  );
}
