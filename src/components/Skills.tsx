import { Plus } from "lucide-react";
import { foundations, skillGroups } from "@/lib/canonical";

/** One row of the band: the short skill names, every third one in red, the rest drawn in outline. */
function Row({ names, shift, className }: { names: string[]; shift: number; className: string }) {
  return (
    <div className={`skill-row whitespace-nowrap ${className}`}>
      {[...names, ...names].map((name, i) => (
        <span key={i} className={`mr-[0.35em] ${(i + shift) % 3 === 0 ? "text-red" : "skill-outline"}`}>
          {name}
        </span>
      ))}
    </div>
  );
}

export default function Skills() {
  // The band repeats the list below in large type, so it is hidden from screen readers.
  const names = skillGroups.flatMap((group) => group.skills.map((skill) => skill.name)).filter((name) => name.length <= 12);
  return (
    <section id="skills" className="section">
      <div aria-hidden="true" className="-mt-6 mb-16 overflow-x-clip font-display text-[clamp(3.5rem,9.5vw,10rem)] font-extrabold leading-[1.02] tracking-[-0.035em] sm:mb-20">
        <Row names={names} shift={0} className="skill-row-a" />
        <Row names={[...names].reverse()} shift={1} className="skill-row-b" />
      </div>
      <div className="wrap">
        <h2 className="h2">Skills and tools</h2>
        <p className="lede mt-7">
          The languages, frameworks and tools I know.
        </p>
        <div className="mt-16">
          {skillGroups.map((group) => (
            <div key={group.title} className="grid grid-cols-1 gap-x-8 gap-y-3 border-t border-line py-7 lg:grid-cols-12">
              <h3 className="text-[18px] font-semibold leading-[1.6] lg:col-span-3">{group.title}</h3>
              <ul className="flex flex-wrap gap-x-8 gap-y-2 lg:col-span-9">
                {group.skills.map((skill) => (
                  <li key={skill.id} className="font-display text-[clamp(1.2rem,1.75vw,1.7rem)] font-semibold leading-[1.35] tracking-[-0.025em]">
                    {skill.name}
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <details className="group border-y border-line">
            <summary className="flex cursor-pointer list-none items-center gap-4 py-7 text-[18px] font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex-1">The mathematics and machine learning I studied underneath</span>
              <Plus className="h-5 w-5 shrink-0 transition-transform duration-200 ease-out group-open:rotate-45" aria-hidden="true" />
            </summary>
            <div className="grid gap-x-8 gap-y-7 pb-10 sm:grid-cols-2 lg:ml-[25%]">
              {foundations.areas.map((area) => (
                <div key={area.id}>
                  <h3 className="text-[18px] font-semibold leading-[1.6]">{area.name}</h3>
                  <p className="max-w-[56ch] text-[16px] leading-[1.55] text-ink-2">{area.topics.join(", ")}</p>
                </div>
              ))}
            </div>
          </details>
        </div>
      </div>
    </section>
  );
}
