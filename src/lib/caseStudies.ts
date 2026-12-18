/** Server side only: the case studies are long, so keep them out of client components. */
import caseStudies from "@/data/case-studies.json";
import type { ChromeObject } from "@/lib/chrome/shader";
import { projects } from "@/lib/canonical";
import type { Project } from "@/types/portfolio";

export type Block =
  | { p: string }
  | { h: string }
  | { list: string[] }
  | { image: { src: string; alt: string; width: number; height: number; caption: string } }
  | { gallery: { caption: string; images: { src: string; width: number; height: number; caption: string }[] } }
  | { flow: { caption: string; steps: { label: string; kind: string; note: string }[] } }
  | { table: { caption: string; head: string[]; rows: string[][] } }
  | { bars: { caption: string; series: string[]; rows: { label: string; values: number[]; shown: string[] }[] } };

export interface CaseStudy {
  slug: string;
  object: ChromeObject;
  title: string;
  finding: string;
  /** Plain-language summary for the home page. **Text like this** is a key idea. */
  summary: string;
  abstract: string;
  facts: { value: string; label: string }[];
  sections: { heading: string; blocks: Block[] }[];
  references: { label: string; url: string }[];
  project: Project;
}

/** Shrinks a giant name sized for ten letters, so a longer one still fits the width. */
export const fit = (vw: number, name: string) => +((vw * 10) / Math.max(10, name.length)).toFixed(2);

const ORDER = ["talisman", "chikitsync", "texttosql"];

export const studies: CaseStudy[] = ORDER.map((slug) => {
  const study = caseStudies.find((s) => s.slug === slug);
  const project = projects.find((p) => p.id === study?.project);
  if (!study || !project) throw new Error(`Case study ${slug} has no data or no project`);
  return { ...(study as unknown as Omit<CaseStudy, "project">), project };
});
