import { Plus } from "lucide-react";
import { foundations, skillGroups } from "@/lib/canonical";

/** Anything short of "built" says so beside its name. */
const NOTE: Record<string, string> = { EXPERIMENTAL: "experimental", LEARNING: "learning", UNVERIFIED: "familiar" };

export default function Skills() {
  return (
    <section id="skills" className="section">
      <div className="wrap">
        <h2 className="h2">What I build with</h2>
        <p className="lede mt-7">
          Names on their own are in projects I have built. The rest say how far along I am.
        </p>
        <div className="mt-16">
          {skillGroups.map((group) => (
            <div key={group.title} className="grid grid-cols-1 gap-x-8 gap-y-3 border-t border-line py-7 lg:grid-cols-12">
              <h3 className="text-[18px] font-semibold leading-[1.6] lg:col-span-3">{group.title}</h3>
              <ul className="flex flex-wrap gap-x-8 gap-y-2 lg:col-span-9">
                {group.skills.map((skill) => (
                  <li key={skill.id} className="font-display text-[clamp(1.2rem,1.75vw,1.7rem)] font-semibold leading-[1.35] tracking-[-0.025em]">
                    <span className={NOTE[skill.tag] ? "text-muted" : ""}>{skill.name}</span>
                    {NOTE[skill.tag] && (
                      <span className="ml-2 font-sans text-[15px] font-medium tracking-normal text-red-ink">{NOTE[skill.tag]}</span>
                    )}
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
