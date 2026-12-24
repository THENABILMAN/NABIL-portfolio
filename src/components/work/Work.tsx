import Link from "next/link";
import { studies, type CaseStudy } from "@/lib/caseStudies";

/** The screen that stands in front of each name, and the size at which the name fills the width. */
export const SCREENS: Record<string, { src: string; width: number; height: number; alt: string; size: string }> = {
  talisman: { src: "/work/talisman/live.webp", width: 1818, height: 1128, alt: "Talisman Agent listening, with a live log of what it did", size: "14.7cqw" },
  chikitsync: { src: "/work/chikitsync/chat.webp", width: 1440, height: 900, alt: "Chikitsync suggesting doctors from a patient's symptoms", size: "12.1cqw" },
  texttosql: { src: "/work/texttosql-admin-ask.png", width: 1384, height: 892, alt: "TEXTtoSQL writing a query from a plain question and running it", size: "12.5cqw" },
};

function Sheet({ study, index }: { study: CaseStudy; index: number }) {
  const { project } = study;
  const screen = SCREENS[study.slug];
  const right = index % 2 === 0;
  return (
    <article aria-labelledby={`work-${study.slug}`} className="sheet pb-10 pt-20 lg:pb-24 lg:pt-28">
      <div className="contour" />
      <svg className={`slash ${right ? "right-0" : "left-0 -scale-x-100"}`} viewBox="0 0 400 900" preserveAspectRatio="xMaxYMid meet" aria-hidden="true">
        <polygon points="400,120 400,300 190,450 400,600 400,780 40,520 40,380" />
      </svg>
      <div className="wrap relative"><div className="fit">
        <h3 id={`work-${study.slug}`} className="name display whitespace-nowrap uppercase !leading-[0.8]" style={{ fontSize: screen.size }}>
          {study.slug === "talisman" ? "Talisman" : project.title}
        </h3>
        <div className="relative mt-[-1.6cqw] lg:grid lg:grid-cols-12 lg:items-end">
          <Link
            href={`/work/${study.slug}`}
            tabIndex={-1}
            aria-hidden="true"
            className={`shot block p-1.5 pt-5 lg:row-start-1 lg:p-2.5 lg:pt-7 ${right ? "lg:col-span-8 lg:col-start-1" : "lg:col-span-8 lg:col-start-5"}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={screen.src} width={screen.width} height={screen.height} alt="" loading="lazy" className="block h-auto w-full" />
          </Link>
          <div
            className={`glass-card relative mx-3 -mt-10 p-6 !bg-[rgb(240_241_243/0.86)] sm:p-8 lg:row-start-1 lg:mx-0 lg:mb-[-2.5rem] lg:mt-0 ${right ? "lg:col-span-5 lg:col-start-8" : "lg:col-span-5 lg:col-start-1"}`}
          >
            <p className="max-w-[34ch] text-[19px] font-semibold leading-[1.28] tracking-[-0.02em] sm:text-[23px]">{study.finding}</p>
            <dl className="mt-6">
              {study.facts.map((fact) => (
                <div key={fact.label} className="flex items-baseline gap-4 border-t border-line py-2.5">
                  <dt className="order-2 text-[14px] leading-snug text-ink-2 sm:text-[15px]">{fact.label}</dt>
                  <dd className="order-1 w-[6.4rem] shrink-0 font-mono text-[17px] font-bold tabular-nums">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-5 flex flex-wrap gap-2.5">
              <Link href={`/work/${study.slug}`} className="btn-main max-sm:px-4">
                Read the case study<span className="sr-only"> on {project.title}</span>
              </Link>
              <a href={project.downloadUrl ?? project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-quiet max-sm:px-4">
                {project.downloadUrl ? "Download" : "Code"}
                <span className="sr-only"> for {project.title}, opens in a new tab</span>
              </a>
            </div>
          </div>
        </div>
      </div></div>
    </article>
  );
}

export default function Work() {
  return (
    <section id="work" aria-labelledby="work-title">
      <h2 id="work-title" className="sr-only">
        Three systems, designed and built
      </h2>
      {studies.map((study, i) => (
        <Sheet key={study.slug} study={study} index={i} />
      ))}
    </section>
  );
}
