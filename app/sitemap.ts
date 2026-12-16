import type { MetadataRoute } from "next";
import { units } from "@/lib/game/units";
import { SITE_URL } from "@/lib/site/site";

/**
 * Every page of the site that is the same for everyone: the sections, then
 * each unit's page and its lab. The Board Planner has no tab of its own and
 * is listed all the same. What players make is left out: their strategies
 * and their own pages.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const sections = [
    "",
    "/upgrades",
    "/specialists",
    "/lab",
    "/strategies",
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
