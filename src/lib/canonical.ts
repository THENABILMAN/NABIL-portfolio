import canonical from "@/data/canonical.json";
import type {
  Education,
  Experience,
  Project,
  ProjectCategoryKey,
  SkillItem,
} from "@/types/portfolio";

type CanonicalProject = (typeof canonical.projects)[number];

/** Resume order; projects not listed keep their place after these. */
const SHOWCASE_ORDER = ["talisman-agent", "medimatch-ai", "texttosql", "fitman", "jarvis", "rag-agent"];
const rank = (id: string) => (SHOWCASE_ORDER.indexOf(id) + 1 || SHOWCASE_ORDER.length + 1);

/** The three projects with a case study. Everything else is shown as learning work. */
const FLAGSHIPS = new Set(["talisman-agent", "medimatch-ai", "texttosql"]);

const HIDDEN_FROM_SHOWCASE = new Set(["portfolio-digital-twin"]);

const CATEGORY: Record<string, { label: string; key: ProjectCategoryKey }> = {
  "medimatch-ai": { label: "Full-Stack & Agents", key: "fullstack" },
  texttosql: { label: "Agentic & NLP", key: "agentic" },
  "talisman-agent": { label: "Voice & Real-Time", key: "voice" },
  jarvis: { label: "Voice & Real-Time", key: "voice" },
  "livekit-vision-agent": { label: "Computer Vision", key: "vision" },
  fitman: { label: "Full-Stack & Multi-Agent", key: "fullstack" },
  "autonomous-agent-system": { label: "Agentic & RAG", key: "agentic" },
  "rag-agent": { label: "Agentic & RAG", key: "agentic" },
  "resume-analyzer": { label: "Agentic & NLP", key: "agentic" },
  "realtime-voice-agent": { label: "Voice & Real-Time", key: "voice" },
  "bangla-voice-agent": { label: "Voice & Bengali NLP", key: "voice" },
  "livekit-mcp-assistant": { label: "Agentic & RAG", key: "agentic" },
  "vision-ocr": { label: "Computer Vision", key: "vision" },
};

function asText(value: unknown): string {
  if (Array.isArray(value)) return value.filter(Boolean).join(" ");
  if (typeof value === "string") return value.trim();
  return "";
}

function optionalUrl(value: unknown): string | undefined {
  return typeof value === "string" && value.startsWith("http") ? value : undefined;
}

/** "Version 0.4.0 · Free · Windows 10 and 11" */
function releaseLine(release: { version?: string; price?: string; platform?: string }): string {
  return [release.version && `Version ${release.version}`, release.price, release.platform].filter(Boolean).join(" · ");
}

function statusDisplay(status: string): { label: string; type: Project["statusType"] } {
  switch (status) {
    case "active_development":
      return { label: "In development", type: "active" };
    case "experimental":
      return { label: "Experimental", type: "experimental" };
    case "prototype":
      return { label: "Prototype", type: "prototype" };
    case "completed":
      return { label: "Completed", type: "completed" };
    default:
      return { label: status.replaceAll("_", " "), type: "completed" };
  }
}

function mapProject(p: CanonicalProject): Project {
  const cat = CATEGORY[p.id] ?? ("category" in p && p.category === "foundations" ? { label: "ML foundations", key: "foundations" as const } : undefined) ?? { label: "Project", key: "agentic" as const };
  const st = statusDisplay(p.status);
  const limitations = asText(p.limitations);
  const architectureText = asText(p.architecture);
  // Only the first sentence is the flow; later sentences are commentary.
  const flowSource =
    typeof p.data_flow === "string" && p.data_flow.includes("→")
      ? p.data_flow
      : architectureText.includes("→")
        ? architectureText.split(/(?<=\.)\s/)[0]
        : "";
  const pipeline = flowSource
    ? flowSource
        .split("→")
        .map((s) => s.trim().replace(/\.$/, ""))
        .filter((s) => s.length > 0 && s.length < 80)
    : undefined;

  return {
    id: p.id,
    title: p.name,
    subtitle: p.one_line,
    description: asText(p.problem),
    category: cat.label,
    categoryKey: cat.key,
    status: st.label,
    statusType: st.type,
    featured: FLAGSHIPS.has(p.id),
    techStack: p.technologies ?? [],
    githubUrl: optionalUrl(p.github),
    demoUrl: optionalUrl(p.demo),
    downloadUrl: "download" in p ? optionalUrl(p.download) : undefined,
    release: "release" in p && p.release ? releaseLine(p.release) : undefined,
    highlights: [
      ...asText(p.nabil_contribution)
        .split(/(?<=\.)\s+/)
        .map((s) => s.trim())
        .filter((s) => s.length > 24)
        .slice(0, 4),
      limitations ? `Limitation: ${limitations}` : "",
    ].filter(Boolean),
    pipelineFlow: pipeline,
    goal: asText(p.goal),
    contribution: asText(p.nabil_contribution),
    limitations: Array.isArray(p.limitations)
      ? p.limitations.filter((l): l is string => typeof l === "string")
      : limitations
        ? [limitations]
        : [],
    results: /^(Not documented|No latency study)/.test(asText(p.results)) ? "" : asText(p.results),
  };
}

const person = canonical.person;
const educationRaw = canonical.education;
const experienceRaw = canonical.experience;
const skillsRaw = canonical.skills;

export const academicInterests = educationRaw.academic_interests;

export const personalInfo = {
  name: person.name,
  headline: person.headline,
  location: person.location,
  email: person.email,
  phone: person.phone,
  linkedin: person.linkedin,
  github: person.github,
  instagram: person.instagram,
  githubUsername: `@${person.brand}`,
  resumeUrl: person.links.resume,
  availability: person.availability,
  summary: person.summary.trim(),
};

export const education: Education = {
  degree: educationRaw.degree,
  institution: educationRaw.institution,
  period: educationRaw.period,
  location: educationRaw.location,
  highlights: educationRaw.highlights,
};

export const experience: Experience[] = experienceRaw.map((exp) => ({
  id: exp.id,
  role: exp.role,
  company: exp.company,
  department: `${exp.team} Team`,
  period: exp.period,
  location: exp.location,
  status: exp.status.replaceAll("_", " "),
  summary: exp.summary.trim(),
  bullets: exp.responsibilities,
  skillsUsed: exp.technologies,
  lessons: exp.lessons_learned ?? [],
}));

export const projects: Project[] = canonical.projects
  .filter((p) => !HIDDEN_FROM_SHOWCASE.has(p.id))
  .map(mapProject)
  .sort((a, b) => rank(a.id) - rank(b.id));

/** Showcase order of the project groups; an empty group is not rendered. */
export const projectGroups = (
  [
    { key: "fullstack", title: "Full-stack AI products" },
    { key: "agentic", title: "Agents and RAG" },
    { key: "voice", title: "Voice and real-time" },
    { key: "vision", title: "Computer vision" },
    { key: "foundations", title: "Machine learning foundations" },
  ] as const
)
  .map((g) => ({ ...g, projects: projects.filter((p) => p.categoryKey === g.key && !p.featured) }))
  .filter((g) => g.projects.length > 0);

export const foundations = canonical.foundations;

/** Readable names for the ids the knowledge base cites as skill evidence. */
const EVIDENCE_NAME: Record<string, string> = Object.fromEntries([
  ...canonical.projects.map((p) => [p.id, p.name] as const),
  ...experienceRaw.map((e) => [e.id, `${e.company} internship`] as const),
  ["portfolio-digital-twin", "this site"],
]);

function toSkill(s: (typeof skillsRaw)[number]): SkillItem {
  const evidence = Array.isArray(s.evidence) ? (s.evidence as unknown[]) : [];
  return {
    id: s.id,
    name: s.name,
    level: s.level,
    tag: s.status,
    group: s.group,
    usedIn: evidence
      .filter((e): e is string => typeof e === "string")
      .map((e) => EVIDENCE_NAME[e] ?? e),
  };
}

/** Skills by domain, strongest evidence first inside each. */
const TAG_ORDER = ["VERIFIED", "BUILT", "EXPERIMENTAL", "LEARNING", "UNVERIFIED"];
export const skillGroups = [...new Set(skillsRaw.map((s) => s.group))].map((title) => ({
  title,
  skills: skillsRaw
    .filter((s) => s.group === title)
    .map(toSkill)
    .sort((a, b) => TAG_ORDER.indexOf(a.tag) - TAG_ORDER.indexOf(b.tag)),
}));
