import Unmask from "@/components/hero/Unmask";
import type { Piece } from "@/components/hero/engine";
import { personalInfo } from "@/lib/canonical";
import { studies } from "@/lib/caseStudies";

const study = (slug: string) => {
  const found = studies.find((s) => s.slug === slug)!;
  return { name: found.project.title, specs: found.facts.map((f) => `${f.value}: ${f.label}`), href: `/work/${slug}`, action: "Read the case study" };
};

/** Each piece stands for something true: what covers everything, what sees, what speaks, what is carried, what it is all made of. */
const PIECES: Piece[] = [
  { id: "jacket", ...study("talisman"), line: "The jacket covers everything. Talisman runs the whole PC." },
  { id: "visor", ...study("chikitsync"), line: "The visor sees ahead. Chikitsync sees the whole doctor's visit." },
  { id: "mask", name: "The agent", line: "The mask speaks for me. Ask it about my work.", specs: ["Answers from my project records", "Shows its sources", "Says so when something is not there"], href: "#agent", action: "Ask a question" },
  { id: "pendant", ...study("texttosql"), line: "It is a pendrive. TEXTtoSQL fits on one." },
  { id: "pins", name: "Skills", line: "Three pins: voice, code and search.", specs: ["Voice agents and local models", "Python backends", "Retrieval with sources"], href: "#skills", action: "See all skills" },
];
const TAGS = [
  { text: "TRK 01 / Talisman", href: "/work/talisman" },
  { text: "TRK 02 / TEXTtoSQL", href: "/work/texttosql" },
];

export default function Hero() {
  return (
    <Unmask pieces={PIECES} tags={TAGS}>
      <h1 className="eyebrow">{personalInfo.name}</h1>
      <p className="claim">
        AI engineer. Voice agents{" "}
        <br />
        and retrieval systems.
      </p>
      <svg className="aim" viewBox="-13 -13 26 26" fill="none" stroke="#4D4A4E" strokeWidth="1.2" aria-hidden="true">
        <circle r="7" />
        <path d="M-13 0H13M0-13V13" />
      </svg>
    </Unmask>
  );
}
