import Drift from "@/components/Drift";
import { personalInfo, projects } from "@/lib/canonical";
import { PIVOT, SHAPES, STAR } from "@/lib/observatory";

/**
 * Where the tube turns: its pivot, as a share of each picture. Later rules win in CSS and the first matching
 * source wins in a picture, so the shapes are written in reverse.
 */
const tiltOrigins = [...SHAPES]
  .reverse()
  .map((s) => {
    const rule = `.scope-tilt{transform-origin:${s.x}% ${(((s.y - PIVOT * s.unit) / s.height) * 100).toFixed(3)}%}`;
    return s.media === "all" ? rule : `@media ${s.media}{${rule}}`;
  })
  .join("");

const srcSet = (name: string, widths: number[]) => widths.map((w) => `/observatory/${name}-${w}.webp ${w}w`).join(", ");

/**
 * A half-built observatory at midnight. Its telescope points at a star, and the star is the dot of
 * the "i" in Nabil. The layers are, back to front: sky, name, star, mountain, words.
 * At the foot the mountain sinks into mist, which is the silver of the rest of the page.
 */
const talisman = projects.find((p) => p.id === "talisman-agent");

export default function Hero() {
  const fallback = SHAPES[SHAPES.length - 1];
  return (
    <Drift className="night on-dark relative isolate flex min-h-[calc(100svh+8rem)] flex-col overflow-x-clip pb-32 lg:min-h-[calc(max(100svh,48vw)+12rem)] lg:pb-48">
      <div aria-hidden="true" className="night-fade pointer-events-none absolute inset-0 -z-20 overflow-hidden bg-night">
        <picture>
          <source media="(min-aspect-ratio: 17/20)" srcSet="/observatory/sky-wide.webp" />
          <img src="/observatory/sky-tall.webp" alt="" className="drift-sky absolute -inset-4 h-[calc(100%+2rem)] w-[calc(100%+2rem)] max-w-none object-cover object-top" />
        </picture>
      </div>

      <h1
        aria-label={personalInfo.name}
        className="relative -z-10 select-none whitespace-nowrap pl-[1.4vw] pt-[calc(4rem+1vw)] font-display text-[34.25vw] font-extrabold leading-[0.96] tracking-[-0.05em] text-red lg:-mb-[3vw] lg:pt-12"
      >
        {/* A dotless i: the star is its dot. */}
        <span aria-hidden="true">Nab{"\u0131"}l</span>
      </h1>

      <div aria-hidden="true" className="night-fade pointer-events-none absolute inset-0 -z-10 select-none overflow-hidden">
        <div className="absolute inset-x-0 top-[calc(4rem+1vw)] lg:top-12">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/observatory/star.webp"
            alt=""
            className="star absolute w-[58vw] max-w-none lg:w-[36vw]"
            style={{ left: `${STAR.x}vw`, top: `${STAR.y}vw` }}
          />
          <style>{tiltOrigins}</style>
          <div className="drift-ground absolute left-0 top-0 w-[100vw]">
            <picture>
              {SHAPES.slice(0, -1).map((shape) => (
                <source
                  key={shape.name}
                  media={shape.media}
                  srcSet={srcSet(shape.name, shape.widths)}
                  sizes="100vw"
                  width={100}
                  height={shape.height}
                />
              ))}
              <img
                src={`/observatory/${fallback.name}-${fallback.widths[0]}.webp`}
                alt=""
                width={100}
                height={fallback.height}
                fetchPriority="high"
                draggable={false}
                className="block h-auto w-full max-w-none"
              />
            </picture>
            {/* The telescope's tube, on its own layer so it can follow the pointer up and down. */}
            <picture>
              {SHAPES.slice(0, -1).map((shape) => (
                <source
                  key={shape.name}
                  media={shape.media}
                  srcSet={srcSet(`${shape.name}-scope`, shape.widths)}
                  sizes="100vw"
                  width={100}
                  height={shape.height}
                />
              ))}
              <img
                src={`/observatory/${fallback.name}-scope-${fallback.widths[0]}.webp`}
                alt=""
                width={100}
                height={fallback.height}
                fetchPriority="high"
                draggable={false}
                className="scope-tilt absolute inset-0 h-full w-full max-w-none"
              />
            </picture>
          </div>
        </div>
      </div>

      <div className="wrap relative mt-auto pb-8 pt-[66vw] text-white sm:pt-[30vw] lg:pb-[min(6svh,3.5rem)] lg:pt-5">
        <p className="max-w-[27rem] text-[19px] font-medium leading-[1.4] sm:text-[21px] lg:max-w-[21rem] xl:max-w-[24rem]">
          AI engineer in Dhaka. I build voice agents, retrieval systems and the Python that runs them. My latest,
          Talisman, is a voice assistant that runs on your own PC.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <a href="#work" className="btn-red">
            See the work
          </a>
          <a href={talisman?.downloadUrl ?? "#work"} target="_blank" rel="noopener noreferrer" className="btn-light">
            Get Talisman<span className="sr-only"> for Windows, opens in a new tab</span>
          </a>
          <a href={`mailto:${personalInfo.email}`} className="btn-light">
            Email Nabil
          </a>
        </div>
      </div>
    </Drift>
  );
}
