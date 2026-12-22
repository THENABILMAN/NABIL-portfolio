import { Plus } from "lucide-react";
import { foundations, skillGroups } from "@/lib/canonical";

/** Skills with a project behind them. The rest are named as learning, never mixed in. */
const PROVEN = new Set(["VERIFIED", "BUILT", "EXPERIMENTAL"]);
const proven = skillGroups
  .map((group) => ({ ...group, skills: group.skills.filter((skill) => PROVEN.has(skill.tag)) }))
  .filter((group) => group.skills.length > 0);
const learning = skillGroups.flatMap((group) => group.skills).filter((skill) => !PROVEN.has(skill.tag));

export default function Skills() {
  return (
    <section id="skills" className="section">
      <div className="wrap">
        <h2 className="h2">Skills</h2>
        <p className="lede mt-5">Everything in the main list is used in a project or in my internship.</p>
        <div className="mt-12">
          {proven.map((group) => (
            <div key={group.title} className="grid grid-cols-1 gap-x-8 gap-y-1 border-t border-line py-4 lg:grid-cols-12">
              <h3 className="text-[17px] font-semibold leading-[1.6] lg:col-span-3">{group.title}</h3>
              <p className="text-[19px] leading-[1.5] lg:col-span-9">{group.skills.map((skill) => skill.name).join(", ")}</p>
            </div>
          ))}
          <div className="grid grid-cols-1 gap-x-8 gap-y-1 border-t border-line py-4 lg:grid-cols-12">
            <h3 className="text-[17px] font-semibold leading-[1.6] lg:col-span-3">Learning or tried briefly</h3>
            <p className="text-[17px] leading-[1.6] text-ink-2 lg:col-span-9">{learning.map((skill) => skill.name).join(", ")}</p>
          </div>
          <details className="group border-y border-line">
            <summary className="flex cursor-pointer list-none items-center gap-4 py-4 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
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
