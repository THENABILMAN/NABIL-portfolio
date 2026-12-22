import { Plus } from "lucide-react";
import { projectGroups } from "@/lib/canonical";
import type { Project } from "@/types/portfolio";

function Row({ project }: { project: Project }) {
  return (
    <details className="group border-t border-line">
      <summary className="flex cursor-pointer list-none items-start gap-4 py-4 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:gap-8">
          <h3 className="text-[19px] font-semibold leading-snug">{project.title}</h3>
          <span className="mt-1 block text-[17px] leading-snug text-ink-2 sm:mt-0">{project.subtitle}</span>
        </span>
        <Plus
          className="mt-0.5 h-5 w-5 shrink-0 transition-transform duration-200 ease-out group-open:rotate-45"
          aria-hidden="true"
        />
      </summary>
      <div className="pb-8 pr-9 pt-2 sm:grid sm:grid-cols-2 sm:gap-8">
        <p className="text-[16px] font-semibold text-red-ink">{project.status}</p>
        <div className="mt-3 space-y-4 text-[17px] leading-[1.55] text-ink-2 sm:mt-0">
          <p className="max-w-[62ch]">{project.contribution}</p>
          {project.techStack.length > 0 && <p className="max-w-[62ch]">Built with {project.techStack.join(", ")}.</p>}
          {project.limitations.length > 0 && (
            <p className="max-w-[62ch]">
              <span className="font-semibold text-ink">Limits:</span> {project.limitations.join(" ")}
            </p>
          )}
          {(project.githubUrl || project.demoUrl) && (
            <p className="flex gap-6 font-semibold text-ink">
              {project.githubUrl && (
                <a href={project.githubUrl} target="_blank" rel="noopener noreferrer" className="link py-1">
                  Code<span className="sr-only"> for {project.title}</span>
                </a>
              )}
              {project.demoUrl && (
                <a href={project.demoUrl} target="_blank" rel="noopener noreferrer" className="link py-1">
                  Live demo<span className="sr-only"> of {project.title}</span>
                </a>
              )}
            </p>
          )}
        </div>
      </div>
    </details>
  );
}

const main = projectGroups.filter((group) => group.key !== "foundations").flatMap((group) => group.projects);
const exercises = projectGroups.filter((group) => group.key === "foundations").flatMap((group) => group.projects);

export default function Learning() {
  return (
    <section id="learning" className="section">
      <div className="wrap">
        <h2 className="h2">More projects</h2>
        <p className="lede mt-5">Earlier and smaller builds. Open one for what I did, the tools and its limits.</p>
        <div className="mt-12 border-b border-line">
          {main.map((project) => (
            <Row key={project.id} project={project} />
          ))}
        </div>
        {exercises.length > 0 && (
          <details className="group/all border-b border-line">
            <summary className="flex cursor-pointer list-none items-center gap-4 py-5 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
              <span className="flex-1">{exercises.length} smaller machine learning exercises</span>
              <Plus className="h-5 w-5 shrink-0 transition-transform duration-200 ease-out group-open/all:rotate-45" aria-hidden="true" />
            </summary>
            <div className="pb-6 sm:pl-8">
              {exercises.map((project) => (
                <Row key={project.id} project={project} />
              ))}
            </div>
          </details>
        )}
      </div>
    </section>
  );
}
