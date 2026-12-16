import type { MetadataRoute } from "next";
import { studies } from "@/lib/caseStudies";
import { SITE_URL } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return [{ url: `${SITE_URL}/` }, ...studies.map(({ slug }) => ({ url: `${SITE_URL}/work/${slug}` }))];
}
