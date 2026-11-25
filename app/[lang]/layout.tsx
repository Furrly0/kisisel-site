import type { Viewport } from "next";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { ScrollTimecode } from "@/components/ScrollTimecode";
import { fontVariables } from "@/lib/fonts";
import { getDictionary, locales } from "@/lib/i18n";
import { resolveLocale, type LangParams } from "@/lib/page";
import { pageHref, pages } from "@/lib/routes";
import "../globals.css";

export const dynamicParams = false;

export function generateStaticParams() {
  return locales.map((lang) => ({ lang }));
}

export const viewport: Viewport = { themeColor: "#0a0d14" };

export default async function LocaleLayout({
  children,
  params,
}: LangParams & { children: React.ReactNode }) {
  const locale = await resolveLocale(params);
  const { nav, ui, site } = getDictionary(locale);
  const links = pages.map(({ key, segment }) => ({
    href: pageHref(locale, segment),
    label: nav[key],
  }));

  return (
    <html lang={locale} className={fontVariables}>
      <body className="flex min-h-dvh flex-col">
        <a
          href="#icerik"
          className="type-label sr-only z-[60] bg-cobalt text-bone focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:p-4"
        >
          {ui.skipToContent}
        </a>
        <Header locale={locale} name={site.name} links={links} labels={ui} />
        <main id="icerik" tabIndex={-1} className="flex-1 pt-(--header-h)">
          {children}
        </main>
        <Footer locale={locale} />
        <ScrollTimecode className="fixed right-4 bottom-4 z-40 hidden border border-night-line bg-night-ink px-3 py-2 lg:block" />
      </body>
    </html>
  );
}
