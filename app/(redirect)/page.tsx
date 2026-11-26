import type { Metadata } from "next";
import { defaultLocale, getDictionary } from "@/lib/i18n";
import { pageHref } from "@/lib/routes";
import { alternatesFor } from "@/lib/seo";

const target = pageHref(defaultLocale, "");
const dictionary = getDictionary(defaultLocale);

export const metadata: Metadata = {
  title: dictionary.meta.home.title,
  description: dictionary.meta.home.description,
  robots: { index: false, follow: true },
  alternates: alternatesFor(defaultLocale, (l) => pageHref(l, "")),
};

/** Statik çıktıda sunucu yönlendirmesi olmadığından / -> /tr/ meta refresh ile yapılır. */
export default function RootRedirect() {
  return (
    <main className="frame py-24">
      <meta httpEquiv="refresh" content={`0; url=${target}`} />
      <a href={target} className="link-signal inline-flex min-h-11 items-center">
        {dictionary.site.name}
      </a>
    </main>
  );
}
