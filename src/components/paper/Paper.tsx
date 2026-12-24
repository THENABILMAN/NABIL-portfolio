import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Bars, Flow, Gallery, Picture, Table } from "@/components/paper/Figures";
import { SCREENS } from "@/components/work/Work";
import { education, personalInfo } from "@/lib/canonical";
import { type Block, type CaseStudy } from "@/lib/caseStudies";

const anchor = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Turns "[2]" in the text into a link to that reference. */
function Text({ children }: { children: string }) {
  // The no-break space keeps a reference on the same line as the word before it.
  return children.replaceAll(" [", "\u00a0[").split(/(\[\d+\])/).map((part, i) => {
    const number = part.match(/^\[(\d+)\]$/)?.[1];
    return number ? (
      <a key={i} href={`#ref-${number}`} aria-label={`Reference ${number}`} className="text-[0.82em] text-mark-ink hover:underline">
        {part}
      </a>
    ) : (
      part
    );
  });
}

/** Figures and tables are numbered in the order they appear. */
function labelBlocks(sections: CaseStudy["sections"]) {
  let figures = 0;
  let tables = 0;
  return sections.map((section) => ({
    ...section,
    blocks: section.blocks.map((block) => ({
      block,
      label:
        "table" in block
          ? `Table ${++tables}`
          : "flow" in block || "bars" in block || "image" in block || "gallery" in block
            ? `Figure ${++figures}`
            : "",
    })),
  }));
}

function BlockView({ block, label }: { block: Block; label: string }) {
  if ("h" in block) return <h3 className="mb-3 mt-10 text-[21px] font-semibold leading-snug">{block.h}</h3>;
  if ("p" in block)
    return (
      <p className="mb-5 max-w-[66ch]">
        <Text>{block.p}</Text>
      </p>
    );
  if ("list" in block)
    return (
      <ul className="mb-5 max-w-[66ch] list-disc space-y-4 pl-6 marker:text-mark">
        {block.list.map((item) => (
          <li key={item}>
            <Text>{item}</Text>
          </li>
        ))}
      </ul>
    );
  if ("flow" in block) return <Flow flow={block.flow} label={label} />;
  if ("bars" in block) return <Bars bars={block.bars} label={label} />;
  if ("table" in block) return <Table table={block.table} label={label} />;
  if ("gallery" in block) return <Gallery gallery={block.gallery} label={label} />;
  return <Picture image={block.image} label={label} />;
}

export default function Paper({ study, next }: { study: CaseStudy; next: CaseStudy }) {
  const { project } = study;
  const screen = SCREENS[study.slug];
  const sections = labelBlocks(study.sections);
  return (
    <main id="main-content" className="overflow-x-clip bg-page text-ink">
      <header className="sheet bg-fog pt-28 lg:pt-36">
        <div className="contour" />
        <svg className="slash right-0" viewBox="0 0 400 900" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
          <polygon points="400,120 400,300 190,450 400,600 400,780 40,520 40,380" />
        </svg>
        <div className="wrap relative"><div className="fit">
          <p className="name display whitespace-nowrap uppercase !leading-[0.8]" style={{ fontSize: screen.size }}>
            {study.slug === "talisman" ? "Talisman" : project.title}
          </p>
          <div className="shot relative mx-auto mt-[-1.6cqw] h-[34vw] max-h-[52svh] max-w-[1100px] p-1.5 !pb-0 pt-5 lg:p-2.5 lg:pt-7" style={{ clipPath: "polygon(20px 0, 100% 0, 100% 100%, 0 100%, 0 20px)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={screen.src} width={screen.width} height={screen.height} alt={screen.alt} fetchPriority="high" className="block h-full w-full object-cover object-top" />
          </div>
        </div></div>
      </header>

      <article className="relative mx-auto max-w-[1240px] px-5 pb-16 pt-14 sm:px-12 lg:px-16 lg:pb-28 lg:pt-20">
        <h1 className="display max-w-[19ch] text-[clamp(1.6rem,3.4vw,3.1rem)] !leading-[1.02] lg:max-w-[20ch]">
          {study.title}
        </h1>
        <div className="mt-8 text-[17px] leading-[1.5] text-ink-2">
          <p className="font-semibold text-ink">{personalInfo.name}</p>
          <p>
            {education.institution}, {personalInfo.location}
          </p>
          <p className="mt-3 max-w-[52ch]">
            {project.title} is {project.status.toLowerCase()}. This is a case study of my own project and has not been peer reviewed.
          </p>
        </div>

        <section aria-labelledby="abstract" className="mt-14 border-y-2 border-ink py-9 lg:grid lg:grid-cols-[10rem_1fr]">
          <h2 id="abstract" className="h3 !text-[24px]">
            Abstract
          </h2>
          <div className="mt-4 lg:mt-0">
            <p className="max-w-[68ch] text-[19px] leading-[1.5] sm:text-[22px]">{study.abstract}</p>
            {project.downloadUrl ? (
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <a href={project.downloadUrl} target="_blank" rel="noopener noreferrer" className="btn-main">
                  Download for Windows<span className="sr-only">, opens in a new tab</span>
                </a>
                {project.release && <span className="text-[16px] text-ink-2">{project.release}</span>}
              </div>
            ) : (
              <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-main mt-8">
                View the code<span className="sr-only"> on GitHub, opens in a new tab</span>
              </a>
            )}
          </div>
        </section>

        <div className="lg:grid lg:grid-cols-[10rem_1fr]">
          <nav aria-label="Contents" className="no-print hidden pt-14 lg:block">
            <ol className="sticky top-28 space-y-1 text-[16px]">
              {sections.map((section, i) => (
                <li key={section.heading}>
                  <a href={`#${anchor(section.heading)}`} className="inline-flex gap-2 py-1 text-ink-2 hover:text-mark-ink">
                    <span className="tabular-nums">{i + 1}</span> {section.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0 text-[17px] leading-[1.7] sm:text-[18px]">
            {sections.map((section, i) => (
              <section key={section.heading} aria-labelledby={anchor(section.heading)} className="pt-14">
                <h2
                  id={anchor(section.heading)}
                  className="mb-6 scroll-mt-28 h3 !text-[clamp(1.7rem,2.6vw,2.4rem)]"
                >
                  {section.heading}
                </h2>
                {section.blocks.map(({ block, label }, j) => (
                  <BlockView key={j} block={block} label={label} />
                ))}
              </section>
            ))}

            <section aria-labelledby="references" className="pt-14 font-sans">
              <h2 id="references" className="mb-6 h3 !text-[clamp(1.7rem,2.6vw,2.4rem)]">
                References
              </h2>
              <ol className="space-y-2.5 text-[17px] leading-snug">
                {study.references.map((reference, i) => (
                  <li key={reference.url} id={`ref-${i + 1}`} className="flex scroll-mt-28 gap-4 target:bg-mark/10">
                    <span className="w-7 shrink-0 tabular-nums text-ink-2">[{i + 1}]</span>
                    <a href={reference.url} target="_blank" rel="noopener noreferrer" className="link min-w-0 break-words py-0.5">
                      {reference.label}
                    </a>
                  </li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </article>

      <Link href={`/work/${next.slug}`} className="no-print group sheet block bg-fog py-16 lg:py-24">
        <span className="contour" />
        <span className="wrap relative block">
          <span className="flex items-center gap-3 text-[19px] font-semibold tracking-[-0.02em]">
            Next case study
            <ArrowRight className="h-5 w-5 transition-transform duration-200 ease-out group-hover:translate-x-2" aria-hidden="true" />
          </span>
          <span className="display mt-4 block text-[clamp(1.9rem,7vw,7rem)] transition-colors duration-150 group-hover:text-mark-ink">{next.project.title}</span>
        </span>
      </Link>
    </main>
  );
}
