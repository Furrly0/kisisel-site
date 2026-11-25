import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, type Locale } from "./i18n";
import type { PageKey } from "./routes";

export type LangParams = { params: Promise<{ lang: string }> };

export async function resolveLocale(params: LangParams["params"]): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

export async function pageMetadata(params: LangParams["params"], key: PageKey): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { meta, site } = getDictionary(locale);
  const { title, description } = meta[key];

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      siteName: site.name,
      locale: locale === "tr" ? "tr_TR" : "en_US",
      type: "website",
    },
  };
}
