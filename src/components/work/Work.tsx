import Link from "next/link";
import Chrome from "@/components/chrome/Chrome";
import { studies, type CaseStudy } from "@/lib/caseStudies";

function Flagship({ study, flip }: { study: CaseStudy; flip: boolean }) {
  const { project } = study;
  return (
    <article aria-labelledby={`work-${study.slug}`} className="overflow-x-clip pt-24 sm:pt-32">
      <div className="wrap">
        <h3
          id={`work-${study.slug}`}
          className={`work-name -ml-[0.04em] whitespace-nowrap font-display text-[min(12vw,15rem)] font-extrabold leading-[0.86] tracking-[-0.045em] text-ink ${flip ? "lg:text-right" : ""}`}
        >
          {project.title}
        </h3>
        <div className="grid grid-cols-1 items-start lg:grid-cols-12 lg:gap-x-8">
          <div
            className={`relative z-10 -mt-[7vw] lg:col-span-6 lg:-mt-[8.5vw] ${flip ? "lg:order-1" : "lg:order-2 lg:col-start-7"}`}
          >
            <Chrome object={study.object} sizes="(min-width: 1024px) 50vw, 100vw" />
          </div>
          <div className={`lg:col-span-6 lg:pt-[3.5vw] ${flip ? "lg:order-2" : "lg:order-1 lg:row-start-1"}`}>
            <p className="h3 max-w-[24ch] text-[clamp(1.5rem,2.3vw,2.35rem)]">{study.finding}</p>
            <p className="mt-6 max-w-[46ch] text-[18px] leading-[1.5] text-ink-2">{project.subtitle}</p>
            <dl className="mt-8 max-w-[36rem]">
              {study.facts.map((fact) => (
                <div key={fact.label} className="flex items-baseline gap-6 border-t border-line py-3">
                  <dt className="order-2 text-[16px] leading-snug text-ink-2">{fact.label}</dt>
                  <dd className="order-1 w-[8.5rem] shrink-0 font-display text-[20px] font-bold tracking-[-0.02em]">{fact.value}</dd>
                </div>
              ))}
            </dl>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href={`/work/${study.slug}`} className="btn-dark">
                Read the case study<span className="sr-only"> on {project.title}</span>
              </Link>
              <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="btn-light">
                View the code<span className="sr-only"> for {project.title} on GitHub, opens in a new tab</span>
              </a>
            </div>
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
        <h2 className="h2">Three systems, written up like research</h2>
        <p className="lede mt-7">
          Each case study covers the problem, the method, the measurements and the parts that failed.
        </p>
      </div>
      {studies.map((study, i) => (
        <Flagship key={study.slug} study={study} flip={i % 2 === 1} />
      ))}
    </section>
  );
}
