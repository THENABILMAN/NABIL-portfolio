import Link from "next/link";
import { ArrowRight } from "lucide-react";
import Chrome from "@/components/chrome/Chrome";
import { Bars, Flow, Gallery, Picture, Table } from "@/components/paper/Figures";
import { education, personalInfo } from "@/lib/canonical";
import { fit, type Block, type CaseStudy } from "@/lib/caseStudies";

const anchor = (heading: string) => heading.toLowerCase().replace(/[^a-z0-9]+/g, "-");

/** Turns "[2]" in the text into a link to that reference. */
function Text({ children }: { children: string }) {
  // The no-break space keeps a reference on the same line as the word before it.
  return children.replaceAll(" [", "\u00a0[").split(/(\[\d+\])/).map((part, i) => {
    const number = part.match(/^\[(\d+)\]$/)?.[1];
    return number ? (
      <a key={i} href={`#ref-${number}`} aria-label={`Reference ${number}`} className="font-sans text-[0.82em] text-red-ink hover:underline">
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
  if ("h" in block) return <h3 className="mb-3 mt-10 font-sans text-[21px] font-semibold leading-snug">{block.h}</h3>;
  if ("p" in block)
    return (
      <p className="mb-5 max-w-[66ch]">
        <Text>{block.p}</Text>
      </p>
    );
  if ("list" in block)
    return (
      <ul className="mb-5 max-w-[66ch] list-disc space-y-4 pl-6 marker:text-red">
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
  const sections = labelBlocks(study.sections);
  return (
    <main id="main-content" className="overflow-x-clip">
      <header className="relative">
        <p
          aria-hidden="true"
          style={{ fontSize: `${fit(12.4, project.title)}vw` }}
          className="select-none whitespace-nowrap pl-[2vw] pt-24 font-display font-extrabold leading-[0.9] tracking-[-0.045em] text-red lg:pt-28"
        >
          {project.title}
        </p>
        <div className="relative z-20 ml-auto mr-[2vw] -mt-[8vw] w-[74vw] lg:absolute lg:right-[4vw] lg:top-[6.5vw] lg:mt-0 lg:w-[34vw]">
          <Chrome object={study.object} priority sizes="(min-width: 1024px) 34vw, 74vw" />
        </div>
      </header>

      <article className="relative z-10 mx-auto -mt-[16vw] max-w-[1240px] bg-white px-5 pb-16 pt-[18vw] sm:px-12 lg:mt-[3vw] lg:px-24 lg:pb-28 lg:pt-24">
        <h1 className="max-w-[17ch] font-display text-[clamp(1.9rem,3.5vw,3.3rem)] font-bold leading-[1.06] tracking-[-0.035em] [text-wrap:balance] lg:max-w-[15ch]">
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
          <h2 id="abstract" className="font-display text-[22px] font-bold tracking-[-0.02em]">
            Abstract
          </h2>
          <div className="mt-4 lg:mt-0">
            <p className="max-w-[68ch] font-serif text-[20px] leading-[1.55] sm:text-[22px]">{study.abstract}</p>
            {project.downloadUrl ? (
              <div className="mt-8 flex flex-wrap items-center gap-x-5 gap-y-3">
                <a href={project.downloadUrl} target="_blank" rel="noopener noreferrer" className="btn-dark">
                  Download for Windows<span className="sr-only">, opens in a new tab</span>
                </a>
                {project.release && <span className="text-[16px] text-ink-2">{project.release}</span>}
              </div>
            ) : (
              <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-dark mt-8">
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
                  <a href={`#${anchor(section.heading)}`} className="inline-flex gap-2 py-1 text-ink-2 hover:text-red-ink">
                    <span className="tabular-nums">{i + 1}</span> {section.heading}
                  </a>
                </li>
              ))}
            </ol>
          </nav>

          <div className="min-w-0 font-serif text-[19px] leading-[1.62] sm:text-[20px]">
            {sections.map((section, i) => (
              <section key={section.heading} aria-labelledby={anchor(section.heading)} className="pt-14">
                <h2
                  id={anchor(section.heading)}
                  className="mb-6 scroll-mt-28 font-display text-[clamp(1.6rem,2.4vw,2.2rem)] font-bold leading-tight tracking-[-0.03em]"
                >
                  <span className="mr-3 text-red">{i + 1}</span>
                  {section.heading}
                </h2>
                {section.blocks.map(({ block, label }, j) => (
                  <BlockView key={j} block={block} label={label} />
                ))}
              </section>
            ))}

            <section aria-labelledby="references" className="pt-14 font-sans">
              <h2 id="references" className="mb-6 font-display text-[clamp(1.6rem,2.4vw,2.2rem)] font-bold leading-tight tracking-[-0.03em]">
                References
              </h2>
              <ol className="space-y-2.5 text-[17px] leading-snug">
                {study.references.map((reference, i) => (
                  <li key={reference.url} id={`ref-${i + 1}`} className="flex scroll-mt-28 gap-4 target:bg-red/10">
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

      <Link href={`/work/${next.slug}`} className="no-print group block pt-24 sm:pt-32">
        <span className="wrap flex items-center gap-4 text-[20px] font-semibold">
          Next case study
          <ArrowRight className="h-6 w-6 transition-transform duration-200 ease-out group-hover:translate-x-2" aria-hidden="true" />
        </span>
        <span className="block whitespace-nowrap pl-[2vw] pt-4 font-display text-[12.4vw] font-extrabold leading-[0.95] tracking-[-0.045em] transition-colors duration-200 group-hover:text-red">
          {next.project.title}
        </span>
      </Link>
    </main>
  );
}
