import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getDictionary, isLocale, type Locale } from "./i18n";
import { pageHref, pages, type PageKey } from "./routes";
import { buildMetadata } from "./seo";

export type LangParams = { params: Promise<{ lang: string }> };

export async function resolveLocale(params: LangParams["params"]): Promise<Locale> {
  const { lang } = await params;
  if (!isLocale(lang)) notFound();
  return lang;
}

export const segmentOf = (key: PageKey) => pages.find((page) => page.key === key)!.segment;

export async function pageMetadata(params: LangParams["params"], key: PageKey): Promise<Metadata> {
  const locale = await resolveLocale(params);
  const { title, description } = getDictionary(locale).meta[key];
  return buildMetadata({ locale, title, description, hrefFor: (l) => pageHref(l, segmentOf(key)) });
}
