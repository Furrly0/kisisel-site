import type { MetadataRoute } from "next";
import { getPosts, postHref } from "@/lib/blog";
import { defaultLocale, locales, type Locale } from "@/lib/i18n";
import { pageHref, pages } from "@/lib/routes";
import { absoluteUrl } from "@/lib/site-url";

export const dynamic = "force-static";

const languagesFor = (hrefFor: (l: Locale) => string) => ({
  languages: {
    ...Object.fromEntries(locales.map((l) => [l, absoluteUrl(hrefFor(l))])),
    "x-default": absoluteUrl(hrefFor(defaultLocale)),
  },
});

/** 12 sayfa + 6 blog yazısı; her girişte tr/en/x-default hreflang alternatifleri. */
export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();
  const staticPages = locales.flatMap((locale) =>
    pages.map(({ segment }) => ({
      url: absoluteUrl(pageHref(locale, segment)),
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: segment === "" ? 1 : 0.8,
      alternates: languagesFor((l) => pageHref(l, segment)),
    })),
  );
  const posts = locales.flatMap((locale) =>
    getPosts(locale).map((post) => ({
      url: absoluteUrl(postHref(locale, post.slug)),
      lastModified: new Date(`${post.date}T00:00:00Z`),
      changeFrequency: "yearly" as const,
      priority: 0.7,
      alternates: languagesFor((l) => postHref(l, post.slug)),
    })),
  );
  return [...staticPages, ...posts];
}
