import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site/site";
import { isTestCopy } from "@/lib/site/test-copy";

/**
 * Every page may be crawled, and the sitemap lists them. A test copy of the
 * site asks to be left alone.
 */
export default function robots(): MetadataRoute.Robots {
  if (isTestCopy(process.env.VERCEL_ENV)) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
