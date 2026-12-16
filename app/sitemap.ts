import type { MetadataRoute } from "next";
import { units } from "@/lib/game/units";
import { SECTIONS } from "@/lib/site/sections";
import { SITE_URL } from "@/lib/site/site";

/**
 * Every page of the site that is the same for everyone: the sections, then
 * each unit's page and its lab. The Board Planner has no tab of its own and
 * is listed all the same. What players make is left out: their strategies
 * and their own pages.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const sections = [
    // The home page's address ends without a slash.
    ...SECTIONS.map(({ href }) => (href === "/" ? "" : href)),
    "/board",
  ];
  const unitPages = units.flatMap(({ slug }) => [
    `/units/${slug}`,
    `/lab/${slug}`,
  ]);

  return [...sections, ...unitPages].map((path) => ({
    url: `${SITE_URL}${path}`,
  }));
}
