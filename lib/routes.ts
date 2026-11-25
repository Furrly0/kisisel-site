import type { Locale } from "./i18n";

/** Sıra = sahne numarası. Segmentler iki dilde de aynıdır. */
export const pages = [
  { key: "home", segment: "" },
  { key: "about", segment: "hakkimda" },
  { key: "projects", segment: "projeler" },
  { key: "blog", segment: "blog" },
  { key: "gallery", segment: "galeri" },
  { key: "contact", segment: "iletisim" },
] as const;

export type PageKey = (typeof pages)[number]["key"];

export function pageHref(locale: Locale, segment: string): string {
  return segment ? `/${locale}/${segment}/` : `/${locale}/`;
}

/** Aynı sayfayı diğer dilde açar: /tr/projeler/ -> /en/projeler/ */
export function switchLocale(pathname: string, target: Locale): string {
  const rest = pathname.split("/").filter(Boolean).slice(1);
  return `/${[target, ...rest].join("/")}/`;
}
