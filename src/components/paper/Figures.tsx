import Image from "next/image";
import type { Block } from "@/lib/caseStudies";

type Pick<K extends string> = Extract<Block, Record<K, unknown>>;

function Caption({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <span className="block max-w-[64ch] font-sans text-[16px] leading-[1.45] text-ink-2">
      <strong className="font-semibold text-ink">{label}.</strong> {children}
    </span>
  );
}

/** The order matters here, so the steps are numbered and joined by a line. */
export function Flow({ flow, label }: { flow: Pick<"flow">["flow"]; label: string }) {
  const mark = (kind: string) => (kind === "model" ? "border-mark bg-white text-mark-ink" : "border-ink bg-ink text-white");
  return (
    <figure className="my-12 font-sans">
      <ol className="grid grid-cols-1 lg:grid-cols-5">
        {flow.steps.map((step, i) => (
          <li key={step.label} className="relative flex gap-5 pb-7 last:pb-0 lg:block lg:pb-0 lg:pr-5">
            {i < flow.steps.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute bottom-0 left-[19px] top-0 w-[2px] bg-ink/20 lg:bottom-auto lg:left-0 lg:right-0 lg:top-[19px] lg:h-[2px] lg:w-auto"
              />
            )}
            <span
              aria-hidden="true"
              className={`relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 text-[16px] font-semibold ${mark(step.kind)}`}
            >
              {i + 1}
            </span>
            <span className="block lg:mt-4">
              <strong className="block pt-1.5 text-[18px] font-semibold leading-snug lg:pt-0">
                {step.label}
                <span className="sr-only"> ({step.kind === "model" ? "local model" : "plain code"})</span>
              </strong>
              <span className="mt-1.5 block text-[16px] leading-[1.45] text-ink-2">{step.note}</span>
            </span>
          </li>
        ))}
      </ol>
      <p aria-hidden="true" className="mt-8 flex gap-6 text-[15px] font-medium">
        {[["code", "Plain code"], ["model", "Local model"]].map(([kind, name]) => (
          <span key={kind} className="inline-flex items-center gap-2">
            <span className={`h-4 w-4 rounded-full border-2 ${mark(kind)}`} />
            {name}
          </span>
        ))}
      </p>
      <figcaption className="mt-4">
        <Caption label={label}>{flow.caption}</Caption>
      </figcaption>
    </figure>
  );
}

export function Bars({ bars, label }: { bars: Pick<"bars">["bars"]; label: string }) {
  // The last series is the one the study is about, so it gets the accent.
  const colour = (i: number) => (i === bars.series.length - 1 ? "bg-mark" : "bg-[#868c97]");
  return (
    <figure className="my-12 font-sans">
      {bars.series.length > 1 && (
        <p aria-hidden="true" className="mb-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] font-medium">
          {bars.series.map((name, i) => (
            <span key={name} className="inline-flex items-center gap-2">
              <span className={`h-4 w-4 ${colour(i)}`} />
              {name}
            </span>
          ))}
        </p>
      )}
      <dl className="space-y-5">
        {bars.rows.map((row) => (
          <div key={row.label} className="grid grid-cols-1 gap-x-6 gap-y-1.5 sm:grid-cols-[13rem_1fr] sm:items-center">
            <dt className="text-[17px] font-medium leading-snug">{row.label}</dt>
            <dd className="space-y-1">
              {row.values.map((value, i) => (
                <div key={bars.series[i]} className="flex items-center gap-3">
                  <span className="sr-only">{bars.series[i]}: </span>
                  <span className="h-7 flex-1 bg-ink/[0.06]">
                    <span className={`bar block h-full ${colour(i)}`} style={{ width: `${value}%` }} />
                  </span>
                  <span className="w-[5.2rem] shrink-0 text-[16px] font-semibold tabular-nums">{row.shown[i]}</span>
                </div>
              ))}
            </dd>
          </div>
        ))}
      </dl>
      <figcaption className="mt-6">
        <Caption label={label}>{bars.caption}</Caption>
      </figcaption>
    </figure>
  );
}

export function Table({ table, label }: { table: Pick<"table">["table"]; label: string }) {
  return (
    <div className="my-12 font-sans">
      <table className="w-full border-collapse text-left text-[15px] sm:text-[17px] leading-snug">
        <caption className="pb-4 text-left">
          <Caption label={label}>{table.caption}</Caption>
        </caption>
        <thead>
          <tr className="border-y-2 border-ink">
            {table.head.map((cell) => (
              <th key={cell} scope="col" className="py-3 pr-4 align-top sm:pr-6 font-semibold last:pr-0">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="border-b-2 border-ink">
          {table.rows.map((row) => (
            <tr key={row[0]} className="border-b border-line last:border-0">
              {row.map((cell, i) =>
                i === 0 ? (
                  <th key={i} scope="row" className="py-3 pr-4 align-top sm:pr-6 font-normal">
                    {cell}
                  </th>
                ) : (
                  <td key={i} className="py-3 pr-4 align-top sm:pr-6 tabular-nums text-ink-2 last:pr-0">
                    {cell}
                  </td>
                )
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Picture({ image, label }: { image: Pick<"image">["image"]; label: string }) {
  return (
    <figure className="my-12">
      <Image
        src={image.src}
        alt={image.alt}
        width={image.width}
        height={image.height}
        sizes="(min-width: 1100px) 900px, 92vw"
        className="h-auto w-full"
      />
      <figcaption className="mt-4">
        <Caption label={label}>{image.caption}</Caption>
      </figcaption>
    </figure>
  );
}

/** Many screenshots at once: each is cropped to its top and links to the full image. */
export function Gallery({ gallery, label }: { gallery: Pick<"gallery">["gallery"]; label: string }) {
  return (
    <figure className="mb-12 mt-6 font-sans">
      <ul className="grid grid-cols-1 gap-x-6 gap-y-8 sm:grid-cols-2">
        {gallery.images.map((image) => (
          <li key={image.src}>
            <a href={image.src} target="_blank" rel="noopener noreferrer" className="group block">
              <Image
                src={image.src}
                alt=""
                width={image.width}
                height={image.height}
                sizes="(min-width: 640px) 450px, 92vw"
                className={`aspect-[8/5] w-full border border-ink/15 bg-ink/5 object-top ${image.width < 600 ? "object-contain" : "object-cover"}`}
              />
              <span className="mt-2.5 block text-[16px] leading-[1.4] text-ink group-hover:text-mark-ink group-hover:underline">
                {image.caption}
                <span className="sr-only">, full size screenshot, opens in a new tab</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
      <figcaption className="mt-6">
        <Caption label={label}>{gallery.caption}</Caption>
      </figcaption>
    </figure>
  );
}
