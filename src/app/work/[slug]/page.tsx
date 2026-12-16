import type { Metadata } from "next";
import { notFound } from "next/navigation";
import ContactSection from "@/components/contact/ContactSection";
import Paper from "@/components/paper/Paper";
import { studies } from "@/lib/caseStudies";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => studies.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const study = studies.find((s) => s.slug === slug);
  if (!study) return {};
  const title = `${study.title} | ${study.project.title}`;
  // Setting openGraph here replaces the inherited one, image included.
  const images = ["/opengraph-image.png"];
  return {
    title,
    description: study.finding,
    alternates: { canonical: `/work/${slug}` },
    openGraph: { title, description: study.finding, url: `/work/${slug}`, type: "article", images },
    twitter: { card: "summary_large_image", title, description: study.finding, images },
  };
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const index = studies.findIndex((s) => s.slug === slug);
  if (index < 0) notFound();
  return (
    <>
      <Paper study={studies[index]} next={studies[(index + 1) % studies.length]} />
      <ContactSection />
    </>
  );
}
