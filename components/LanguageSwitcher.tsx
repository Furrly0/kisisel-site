"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { locales, upper, type Locale } from "@/lib/i18n";
import { switchLocale } from "@/lib/routes";

const languageNames: Record<Locale, string> = { tr: "Türkçe", en: "English" };

/** Aktif sayfayı koruyarak TR/EN arasında geçiş yapar. */
export function LanguageSwitcher({ locale, label }: { locale: Locale; label: string }) {
  const pathname = usePathname();

  return (
    <div role="group" aria-label={label} className="flex items-center">
      {locales.map((target, index) => {
        const active = target === locale;
        const code = upper(target, "en");
        return (
          <span key={target} className="flex items-center">
            {index > 0 && (
              <span aria-hidden="true" className="type-label text-bone-muted">
                /
              </span>
            )}
            <Link
              href={switchLocale(pathname, target)}
              hrefLang={target}
              lang={target}
              aria-current={active ? "true" : undefined}
              aria-label={`${code} · ${languageNames[target]}`}
              className={`type-label relative flex size-11 items-center justify-center transition-colors duration-(--dur-fast) hover:text-electric ${active ? "text-bone" : "text-bone-muted"}`}
            >
              {code}
              {active && (
                <span aria-hidden="true" className="absolute bottom-1.5 size-1 rounded-full bg-electric" />
              )}
            </Link>
          </span>
        );
      })}
    </div>
  );
}
