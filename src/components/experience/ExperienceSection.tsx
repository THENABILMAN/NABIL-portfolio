import { academicInterests, education, experience } from "@/lib/canonical";

/**
 * The wide-screen timeline between the columns: a chrome wire with a bead and the year each entry starts.
 * The newest is red. The wire runs on to the next entry's bead; `reach` is the space it has to cross.
 */
function Wire({ period, first, reach }: { period: string; first: boolean; reach?: string }) {
  const year = period.match(/\d{4}/)?.[0];
  return (
    <div aria-hidden="true" className="relative hidden lg:col-span-1 lg:block">
      <span className={`timeline-bead absolute left-1/2 top-[6px] ${first ? "timeline-bead-red" : ""}`} />
      {year && (
        <span
          className={`absolute left-1/2 top-[38px] -translate-x-1/2 font-display text-[36px] font-extrabold leading-none tracking-[-0.03em] ${first ? "text-red" : "timeline-outline"}`}
        >
          {year}
        </span>
      )}
      <span
        className={`timeline-wire absolute left-1/2 top-[86px] ${reach ? "" : "timeline-wire-end"}`}
        style={{ bottom: reach ? `calc(-1 * ${reach} - 6px)` : "0" }}
      />
    </div>
  );
}

export default function ExperienceSection() {
  return (
    <section id="experience" className="section">
      <div className="wrap">
        <h2 className="h2">Experience and education</h2>
        {experience.map((job, i) => (
          <article key={job.id} className="mt-16 grid grid-cols-1 gap-x-8 gap-y-8 border-t border-line pt-7 lg:grid-cols-12">
            <div className="lg:col-span-4">
              <h3 className="h3">
                {job.role}, {job.company}
              </h3>
              <p className="mt-4 text-[17px] text-ink-2">{job.department}</p>
              <p className="text-[17px] text-ink-2">{job.period}</p>
              <p className="text-[17px] text-ink-2">{job.location}</p>
            </div>
            <Wire period={job.period} first={i === 0} reach={i < experience.length - 1 ? "5.75rem" : "5.25rem"} />
            <div className="max-w-[62ch] text-[18px] leading-[1.55] lg:col-span-7">
              <p>{job.summary}</p>
              <ul className="mt-5 list-disc space-y-1.5 pl-5 text-ink-2 marker:text-red">
                {job.bullets.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              {job.lessons.length > 0 && (
                <>
                  <h4 className="mt-8 font-semibold">What it taught me</h4>
                  <ul className="mt-2 list-disc space-y-1.5 pl-5 text-ink-2 marker:text-red">
                    {job.lessons.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </article>
        ))}
        <article className="mt-14 grid grid-cols-1 gap-x-8 gap-y-8 border-t border-line pt-7 lg:grid-cols-12">
          <div className="lg:col-span-4">
            <h3 className="h3">{education.institution}</h3>
            <p className="mt-4 text-[17px] text-ink-2">{education.degree}</p>
            <p className="text-[17px] text-ink-2">{education.period}</p>
            <p className="text-[17px] text-ink-2">{education.location}</p>
          </div>
          <Wire period={education.period} first={experience.length === 0} />
          <div className="max-w-[62ch] text-[18px] leading-[1.55] text-ink-2 lg:col-span-7">
            <ul className="list-disc space-y-1.5 pl-5 marker:text-red">
              {education.highlights.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h4 className="mt-8 font-semibold text-ink">Academic interests</h4>
            <p className="mt-2">{academicInterests.join(", ")}</p>
          </div>
        </article>
      </div>
    </section>
  );
}
