import type { Metadata, Viewport } from "next";
import Link from "next/link";
import Axon, { type Card } from "@/components/axon/Axon";
import { personalInfo } from "@/lib/canonical";
import { studies } from "@/lib/caseStudies";

export const metadata: Metadata = {
  title: "Axon: Mohammad Ali Nabil, AI engineer",
  description: "The same portfolio as a cloud of points. It takes the shape of each project, and your cursor stirs it.",
  alternates: { canonical: "/" },
};
export const viewport: Viewport = { themeColor: "#000000", colorScheme: "dark" };

const LOOK: Record<string, Pick<Card, "form" | "kind" | "image" | "alt">> = {
  talisman: { form: "voice", kind: "Voice assistant\nfor Windows", image: "/work/talisman/live.webp", alt: "Talisman Agent listening, with a live log" },
  chikitsync: { form: "health", kind: "Clinic platform\nfor Bangladesh", image: "/work/chikitsync/chat.webp", alt: "Chikitsync suggesting doctors from symptoms" },
  texttosql: { form: "data", kind: "Database lab\non a pendrive", image: "/work/texttosql-admin-ask.png", alt: "TEXTtoSQL writing a query from a plain question" },
};
/** The one measured result that says most about each project. */
const FACT: Record<string, number> = { talisman: 1, chikitsync: 1, texttosql: 0 };

const CARDS: Card[] = studies.map(({ slug, project, facts }) => {
  const fact = facts[FACT[slug]];
  return { slug, name: project.title.replace(" ", "\n"), result: `${fact.value} ${fact.label}`, ...LOOK[slug] };
});

export default function AxonPage() {
  return (
    <Axon cards={CARDS}>
      <section className="work">
        <h2>[work]</h2>
        {CARDS.map((card) => (
          <Link key={card.slug} href={`/work/${card.slug}`}>
            {card.name.replace("\n", " ")}
          </Link>
        ))}
      </section>
      <section>
        <h2>[info]</h2>
        <p>One cloud of points. Move through it to stir it, or choose a project and it takes that shape.</p>
      </section>
      <section>
        <h2>[aims]</h2>
        <p>Voice agents and retrieval systems that run on real machines, built from the model to the screen.</p>
        <p>Each one is written up with what was measured, including what did not work.</p>
      </section>
      <section>
        <h2>[building with]</h2>
        <ul>
          <li>Voice agents</li>
          <li>Local models</li>
          <li>Retrieval with sources</li>
          <li>Python backends</li>
        </ul>
      </section>
      <section>
        <h2>[connect]</h2>
        <Link href="/#agent">Ask -&gt; my AI agent</Link>
        <a href="/resume.pdf">Read -&gt; resume</a>
        <a href={personalInfo.github}>Code -&gt; GitHub</a>
        <a href={`mailto:${personalInfo.email}`}>Mail -&gt; {personalInfo.email}</a>
      </section>
    </Axon>
  );
}
