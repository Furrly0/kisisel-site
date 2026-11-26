import type { MetadataRoute } from "next";
import { SITE_URL, absoluteUrl } from "@/lib/site-url";

export const dynamic = "force-static";

/** Klasik arama motorları ve yapay zekâ tarayıcıları (GPTBot, ClaudeBot, PerplexityBot…) için açık. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/" }],
    sitemap: absoluteUrl("/sitemap.xml"),
    host: SITE_URL,
  };
}
