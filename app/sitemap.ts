import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";
import { units } from "@/lib/units";

/** Every page of the site: the sections, then each unit's page and its lab. */
export default function sitemap(): MetadataRoute.Sitemap {
  const sections = ["", "/upgrades", "/specialists", "/lab", "/board"];
  const unitPages = units.flatMap(({ slug }) => [
    `/units/${slug}`,
    `/lab/${slug}`,
  ]);

  return [...sections, ...unitPages].map((path) => ({
    url: `${SITE_URL}${path}`,
  }));
}
