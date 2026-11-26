import type { Metadata } from "next";
import { publicAssetExists } from "./assets";
import { getDictionary, type Locale } from "./i18n";
import { SITE_URL, absoluteUrl } from "./site-url";

export const ogLocale = (locale: Locale) => (locale === "tr" ? "tr_TR" : "en_US");
export const bcp47 = (locale: Locale) => (locale === "tr" ? "tr-TR" : "en-US");
const other = (locale: Locale): Locale => (locale === "tr" ? "en" : "tr");

/** Kanonik + hreflang (tr, en, x-default=tr). `hrefFor` dile göre kök-göreli yol döndürür. */
export function alternatesFor(locale: Locale, hrefFor: (l: Locale) => string): Metadata["alternates"] {
  return {
    canonical: absoluteUrl(hrefFor(locale)),
    languages: { tr: absoluteUrl(hrefFor("tr")), en: absoluteUrl(hrefFor("en")), "x-default": absoluteUrl(hrefFor("tr")) },
  };
}

type SeoInput = {
  locale: Locale;
  title: string;
  description: string;
  hrefFor: (l: Locale) => string;
  openGraph?: NonNullable<Metadata["openGraph"]>;
};

export function buildMetadata({ locale, title, description, hrefFor, openGraph }: SeoInput): Metadata {
  const { site } = getDictionary(locale);
  return {
    title,
    description,
    alternates: alternatesFor(locale, hrefFor),
    openGraph: {
      type: "website",
      title,
      description,
      url: absoluteUrl(hrefFor(locale)),
      siteName: site.name,
      locale: ogLocale(locale),
      alternateLocale: ogLocale(other(locale)),
      ...openGraph,
    },
    twitter: { card: "summary", title, description },
  };
}

/* ───────── JSON-LD ───────── */

export const ids = {
  person: `${SITE_URL}/#person`,
  website: `${SITE_URL}/#website`,
};

/** Tüm şemalarda aynı `@id` ile bağlanan kişi düğümü. */
export function personNode(locale: Locale) {
  const { site, about } = getDictionary(locale);
  return {
    "@type": "Person",
    "@id": ids.person,
    name: site.name,
    url: absoluteUrl(`/${locale}/`),
    jobTitle: site.title,
    description: about.whoAmI.text,
    affiliation: {
      "@type": "CollegeOrUniversity",
      name: site.university,
      department: { "@type": "EducationalOrganization", name: site.unit },
    },
    knowsAbout: [...about.interests.items, ...about.skills.items.map((s) => s.name)],
    ...(publicAssetExists(about.photo.src) && { image: absoluteUrl(about.photo.src) }),
  };
}

export function websiteNode(locale: Locale) {
  const { site, meta } = getDictionary(locale);
  return {
    "@type": "WebSite",
    "@id": ids.website,
    name: site.name,
    url: absoluteUrl("/"),
    description: meta.home.description,
    inLanguage: ["tr-TR", "en-US"],
    author: { "@id": ids.person },
    publisher: { "@id": ids.person },
  };
}

/** `@graph` sarmalayıcı; `</script>` kaçışı burada yapılır. */
export function jsonLdString(...nodes: object[]): string {
  return JSON.stringify({ "@context": "https://schema.org", "@graph": nodes }).replace(/</g, "\u003c");
}
