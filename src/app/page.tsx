import Agent from "@/components/agent/Agent";
import ContactSection from "@/components/contact/ContactSection";
import ExperienceSection from "@/components/experience/ExperienceSection";
import Hero from "@/components/Hero";
import Skills from "@/components/Skills";
import Learning from "@/components/work/Learning";
import Work from "@/components/work/Work";

export default function Home() {
  return (
    <>
      <main id="main-content">
        <Hero />
        <div aria-hidden="true" className="dusk" />
        <Work />
        <ExperienceSection />
        <Skills />
        <Learning />
        <Agent />
      </main>
      <ContactSection />
    </>
  );
}
