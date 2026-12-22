import Image from "next/image";
import Link from "next/link";
import { studies, type CaseStudy } from "@/lib/caseStudies";

/** The one screen of each product that shows what it does. */
const SHOT: Record<string, { src: string; alt: string; width: number; height: number }> = {
  talisman: {
    src: "/work/talisman/live.webp",
    alt: "Talisman's live log, showing each request, the tool it called and its reply",
    width: 1818,
    height: 1128,
  },
  chikitsync: {
    src: "/work/chikitsync/chat.webp",
    alt: "Chikitsync's assistant suggesting doctors after a patient describes their symptoms",
    width: 1440,
    height: 900,
  },
  texttosql: {
    src: "/work/texttosql-admin-ask.png",
    alt: "TEXTtoSQL showing a question in English, the SQL it wrote and the rows that came back",
    width: 1384,
    height: 892,
  },
};

function Flagship({ study }: { study: CaseStudy }) {
  const { project } = study;
  const shot = SHOT[study.slug];
  return (
    <article aria-labelledby={`work-${study.slug}`} className="mt-20 sm:mt-28">
      <div className="grid grid-cols-1 items-center gap-x-12 gap-y-8 lg:grid-cols-12">
        <Link
          href={`/work/${study.slug}`}
          tabIndex={-1}
          aria-hidden="true"
          className="group relative block lg:order-2 lg:col-span-7"
        >
          <Image
            src={shot.src}
            alt=""
            width={shot.width}
            height={shot.height}
            sizes="(min-width: 1024px) 58vw, 100vw"
            className="work-shot h-auto w-full rounded-xl"
          />
        </Link>
        <div className="lg:order-1 lg:col-span-5">
          <div className="flex items-center gap-4">
            <Image
              src={`/chrome/${study.object}.webp`}
              alt=""
              width={192}
              height={192}
              sizes="96px"
              className="-ml-2 h-20 w-20 shrink-0 object-contain"
            />
            <h3
              id={`work-${study.slug}`}
              className="font-display text-[clamp(1.7rem,3.1vw,3.1rem)] font-extrabold leading-[0.98] tracking-[-0.04em]"
            >
              {project.title}
            </h3>
          </div>
          <p className="mt-5 max-w-[46ch] text-[19px] font-medium leading-[1.5] text-ink">{study.finding}</p>
          <dl className="mt-7 max-w-[34rem]">
            {study.facts.map((fact) => (
              <div key={fact.label} className="flex items-baseline gap-5 border-t border-line py-2.5">
                <dt className="order-2 text-[16px] leading-snug text-ink-2">{fact.label}</dt>
                <dd className="order-1 w-[7rem] shrink-0 font-display text-[18px] font-bold tracking-[-0.02em]">{fact.value}</dd>
              </div>
            ))}
          </dl>
          <p className="mt-4 max-w-[52ch] text-[16px] leading-[1.5] text-ink-2">
            <span className="font-semibold text-ink">Built with</span> {project.techStack.slice(0, 6).join(", ")}
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-3">
            <Link href={`/work/${study.slug}`} className="btn-dark">
              Read the case study<span className="sr-only"> on {project.title}</span>
            </Link>
            {project.downloadUrl ? (
              <a href={project.downloadUrl} target="_blank" rel="noopener noreferrer" className="btn-light">
                Download for Windows<span className="sr-only">: {project.title}, opens in a new tab</span>
              </a>
            ) : (
              <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-light">
                View the code<span className="sr-only"> for {project.title} on GitHub, opens in a new tab</span>
              </a>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}

export default function Work() {
  return (
    <section id="work" className="section relative">
      <div className="wrap">
        <h2 className="h2">Selected work</h2>
        <p className="lede mt-5">
          Three systems I designed and built. Each case study covers the method, the measurements and the parts that failed.
        </p>
        {studies.map((study) => (
          <Flagship key={study.slug} study={study} />
        ))}
      </div>
    </section>
  );
}
