import Link from "next/link";
import Chrome from "@/components/chrome/Chrome";
import Spine, { type SpineItem } from "@/components/work/Spine";
import { fit, studies, type CaseStudy } from "@/lib/caseStudies";

/** Renders **key ideas** in bold ink. */
function Highlighted({ text }: { text: string }) {
  return text.split(/\*\*(.+?)\*\*/).map((part, i) =>
    i % 2 ? (
      <strong key={i} className="font-semibold text-ink">
        {part}
      </strong>
    ) : (
      part
    )
  );
}

type Step = { label: string; kind: string; note: string };

/** The case study's own flow, as a short numbered line: red for a model, ink for plain code. */
function HowItWorks({ steps }: { steps: Step[] }) {
  return (
    <figure className="mt-2 max-w-[30rem] lg:mx-auto lg:mt-0">
      <figcaption className="font-display text-[15px] font-bold tracking-[-0.01em] text-ink">How it works</figcaption>
      <ol className="mt-4">
        {steps.map((step, i) => (
          <li key={step.label} className="relative flex gap-4 pb-4 last:pb-0">
            {i < steps.length - 1 && (
              <span aria-hidden="true" className="absolute bottom-0 left-[13px] top-0 w-[2px] bg-ink/15" />
            )}
            <span
              aria-hidden="true"
              className={`relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 text-[13px] font-semibold ${
                step.kind === "model" ? "border-red bg-white text-red-ink" : "border-ink bg-ink text-white"
              }`}
            >
              {i + 1}
            </span>
            <span className="block pt-0.5 text-[15px] leading-[1.45] text-ink-2">
              <strong className="font-semibold text-ink">{step.label}.</strong> {step.note}
              <span className="sr-only"> ({step.kind === "model" ? "AI model" : "plain code"})</span>
            </span>
          </li>
        ))}
      </ol>
      <p aria-hidden="true" className="mt-5 flex gap-5 text-[13px] font-medium text-ink-2">
        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full border-2 border-red bg-white" />AI model</span>
        <span className="inline-flex items-center gap-2"><span className="h-3 w-3 shrink-0 rounded-full border-2 border-ink bg-ink" />Plain code</span>
      </p>
    </figure>
  );
}

function Flagship({ study, flip }: { study: CaseStudy; flip: boolean }) {
  const { project } = study;
  const flow = study.sections.flatMap((s) => s.blocks).find((b): b is Extract<typeof b, { flow: unknown }> => "flow" in b);
  return (
    <article aria-labelledby={`work-${study.slug}`} className="overflow-x-clip pt-24 sm:pt-32">
      <div className="wrap">
        <h3
          id={`work-${study.slug}`}
          style={{ fontSize: `min(${fit(12, project.title)}vw, 15rem)` }}
          className={`work-name -ml-[0.04em] whitespace-nowrap font-display font-extrabold leading-[0.86] tracking-[-0.045em] text-ink ${flip ? "lg:text-right" : ""}`}
        >
          {project.title}
        </h3>
        <div className="grid grid-cols-1 items-start lg:grid-cols-12 lg:gap-x-8">
          <div
            className={`relative z-10 -mt-[7vw] lg:sticky lg:top-16 lg:col-span-6 lg:-mt-[8.5vw] lg:self-start ${flip ? "lg:order-1" : "lg:order-2 lg:col-start-7"}`}
          >
            <Chrome object={study.object} sizes="(min-width: 1024px) 50vw, 100vw" />
            {flow && (
              <div className="hidden lg:-mt-[1vw] lg:block">
                <HowItWorks steps={flow.flow.steps} />
              </div>
            )}
          </div>
          <div className={`lg:col-span-6 lg:pt-[3.5vw] ${flip ? "lg:order-2" : "lg:order-1 lg:row-start-1"}`}>
            <p className="h3 max-w-[24ch] text-[clamp(1.5rem,2.3vw,2.35rem)]">{study.finding}</p>
            <p className="mt-6 max-w-[50ch] text-[18px] leading-[1.6] text-ink-2">
              <Highlighted text={study.summary} />
            </p>
            <dl className="mt-8 max-w-[36rem]">
              {study.facts.map((fact) => (
                <div key={fact.label} className="flex items-baseline gap-6 border-t border-line py-3">
                  <dt className="order-2 text-[16px] leading-snug text-ink-2">{fact.label}</dt>
                  <dd className="order-1 w-[8.5rem] shrink-0 font-display text-[20px] font-bold tracking-[-0.02em]">{fact.value}</dd>
                </div>
              ))}
            </dl>
            {flow && (
              <div className="mt-10 lg:hidden">
                <HowItWorks steps={flow.flow.steps} />
              </div>
            )}
            <div className="mt-8 flex flex-wrap items-center gap-3">
              {project.downloadUrl && (
                <a href={project.downloadUrl} target="_blank" rel="noopener noreferrer" className="btn-red">
                  Download for Windows<span className="sr-only">: {project.title}, opens in a new tab</span>
                </a>
              )}
              <Link href={`/work/${study.slug}`} className="btn-dark">
                Read the case study<span className="sr-only"> on {project.title}</span>
              </Link>
              {!project.downloadUrl && (
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-light">
                  View the code<span className="sr-only"> for {project.title} on GitHub, opens in a new tab</span>
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}

const HEADING = "Three systems, written up like research";
const LEDE = "Each case study covers the problem, the method, the measurements and the parts that failed.";

/** The first few pictures a case study shows, in its own order. */
function shots(study: CaseStudy) {
  return study.sections
    .flatMap((section) => section.blocks)
    .flatMap((block) => ("image" in block ? [block.image] : "gallery" in block ? block.gallery.images : []))
    .slice(0, 3)
    .map(({ src, width, height }) => ({ src, width, height }));
}

/** The objects that spiral round the spine: the case studies, then the agent. */
const spineItems: SpineItem[] = [
  ...studies.map((study, i) => ({
    n: String(i + 1).padStart(2, "0"),
    name: study.project.title,
    line: study.title,
    href: `/work/${study.slug}`,
    go: "Open the case study",
    object: study.object,
    shots: shots(study),
    ghost: study.project.title.split(" ")[0],
  })),
  {
    n: String(studies.length + 1).padStart(2, "0"),
    name: "Ask the agent",
    line: "Ask the agent about my work.",
    href: "#agent",
    go: "Start a question",
    object: "voice",
  },
];

export default function Work() {
  return (
    <section id="work" className="section relative">
      <Spine items={spineItems} heading={HEADING} lede={LEDE}>
        <div className="wrap">
          <h2 className="h2">{HEADING}</h2>
          <p className="lede mt-7">{LEDE}</p>
        </div>
        {studies.map((study, i) => (
          <Flagship key={study.slug} study={study} flip={i % 2 === 1} />
        ))}
      </Spine>
    </section>
  );
}
