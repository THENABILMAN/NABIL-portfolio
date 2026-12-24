"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { FORMS, startAxon, type AxonApi, type Form } from "./engine";

export interface Card {
  form: Form;
  slug: string;
  name: string;
  kind: string;
  result: string;
  image: string;
  alt: string;
}

/** One dark screen. The cloud takes the shape of whatever is being looked at. */
export default function Axon({ cards, children }: { cards: Card[]; children: React.ReactNode }) {
  const canvas = useRef<HTMLCanvasElement>(null), api = useRef<AxonApi | null>(null);
  const [picked, setPicked] = useState<Form>("all");
  const [looked, setLooked] = useState<Form | null>(null);
  const [ready, setReady] = useState(false);
  const form = looked ?? picked;

  useEffect(() => {
    api.current = startAxon(canvas.current!, () => setReady(true));
    return () => api.current?.dispose();
  }, []);
  useEffect(() => api.current?.form(form), [form]);

  const chips: { form: Form; name: string }[] = [{ form: "all", name: "All" }, ...cards.map((c) => ({ form: c.form, name: c.form })), { form: "nabil", name: "Nabil" }];
  const shown = picked === "all" || picked === "nabil" ? cards : cards.filter((c) => c.form === picked);

  return (
    <div className="axon on-dark">
      <canvas ref={canvas} aria-hidden="true" className={ready ? "ready" : ""} />
      <main id="main-content" className="ui" tabIndex={-1}>
        <header className="brand">
          <svg viewBox="0 0 40 40" fill="none" aria-hidden="true">
            <circle cx="20" cy="20" r="18.5" stroke="#fff" strokeWidth="1.6" />
            <path d="M13 28V12L27 28V12" stroke="#fff" strokeWidth="4" strokeLinejoin="bevel" />
          </svg>
          <h1>
            <span className="sr-only">Mohammad Ali </span>
            <span className="name">Nabil</span>
            <span className="sub">AI engineer</span>
          </h1>
        </header>

        <div className="counter" aria-hidden="true">
          0{FORMS.indexOf(form) + 1}
        </div>

        <div className="tags" role="group" aria-label="Choose a form">
          {chips.map((chip) => (
            <button key={chip.form} type="button" aria-pressed={picked === chip.form} onClick={() => setPicked(chip.form)}>
              {chip.name}
            </button>
          ))}
        </div>

        <nav className="list" aria-label="Projects">
          {shown.map((card) => (
            <Link
              key={card.slug}
              href={`/work/${card.slug}`}
              className="card"
              onPointerEnter={(e) => e.pointerType === "mouse" && setLooked(card.form)}
              onPointerLeave={() => setLooked(null)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setLooked(card.form)}
              onBlur={() => setLooked(null)}
            >
              <span className="thumb">
                <Image src={card.image} alt={card.alt} fill sizes="320px" loading="eager" />
              </span>
              <span className="meta">
                <span className="l">{card.name}</span>
                <span className="r">{card.kind}</span>
              </span>
              <span className="result">{card.result}</span>
            </Link>
          ))}
        </nav>

        <div className="about">{children}</div>
      </main>
    </div>
  );
}
