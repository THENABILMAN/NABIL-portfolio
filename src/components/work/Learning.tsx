import { Plus } from "lucide-react";
import { projectGroups } from "@/lib/canonical";
import type { Project } from "@/types/portfolio";

function Row({ project }: { project: Project }) {
  return (
    <details className="group border-t border-line">
      <summary className="flex cursor-pointer list-none items-start gap-4 py-5 [&::-webkit-details-marker]:hidden">
        <span className="min-w-0 flex-1 sm:grid sm:grid-cols-2 sm:gap-8">
          <h4 className="text-[19px] font-semibold leading-snug">{project.title}</h4>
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

export default function Learning() {
  return (
    <section id="learning" className="section">
      <div className="wrap">
        <h2 className="h2">Built while learning</h2>
        <p className="lede mt-7">
          Earlier and smaller projects, made while I was finding out how each piece works. The three above are the better measure of my work.
        </p>
        <div className="mt-16 space-y-14">
          {projectGroups.map((group) => (
            <div key={group.key} className="grid grid-cols-1 gap-x-8 gap-y-5 lg:grid-cols-12">
              <h3 className="h3 lg:col-span-3">{group.title}</h3>
              <div className="border-b border-line lg:col-span-9">
                {group.projects.map((project) => (
                  <Row key={project.id} project={project} />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
