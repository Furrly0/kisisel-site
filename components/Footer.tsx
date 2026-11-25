import { Mail, MapPin, Phone } from "lucide-react";
import Link from "next/link";
import { getDictionary, upper, type Locale } from "@/lib/i18n";
import { pageHref, pages } from "@/lib/routes";

export function Footer({ locale }: { locale: Locale }) {
  const { site, nav, ui, contact } = getDictionary(locale);
  const heading = "type-label mb-4 text-bone-muted";
  const row = "flex items-center gap-3";
  const link = "link-signal inline-flex min-h-11 min-w-11 items-center";
  const icon = "size-4 shrink-0 text-bone-muted";

  return (
    <footer className="border-t border-night-line pt-24 pb-24 xl:pt-40">
      <div className="frame grid gap-12 md:grid-cols-8 md:gap-x-6 xl:grid-cols-12">
        <div className="md:col-span-8 xl:col-span-6">
          <p className="type-display-lg">{upper(site.name, locale)}</p>
          <p className="mt-4 max-w-[40ch] text-bone-muted">{site.title}</p>
        </div>

        <nav aria-label={ui.footerNav} className="md:col-span-3 xl:col-span-2">
          <h2 className={heading}>{upper(ui.footerPages, locale)}</h2>
          <ul>
            {pages.map(({ key, segment }) => (
              <li key={key}>
                <Link href={pageHref(locale, segment)} className={link}>
                  {nav[key]}
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="md:col-span-5 xl:col-span-4">
          <h2 className={heading}>{upper(ui.footerContact, locale)}</h2>
          <address className="not-italic">
            <p className="flex gap-3 py-2">
              <MapPin aria-hidden="true" className={`mt-1 ${icon}`} />
              <span>
                {contact.address.organization}
                <br />
                {contact.address.street}
                <br />
                {contact.address.locality}
              </span>
            </p>
            <p className={row}>
              <Phone aria-hidden="true" className={icon} />
              <a href={contact.phoneHref} className={link}>
                {contact.phone}
              </a>
            </p>
            <p className={row}>
              <Mail aria-hidden="true" className={icon} />
              <a href={`mailto:${contact.email}`} className={`${link} break-all`}>
                {contact.email}
              </a>
            </p>
          </address>
        </div>
      </div>

      <div className="frame mt-24">
        <div className="flex flex-col gap-2 border-t border-night-line pt-6 text-sm text-bone-muted md:flex-row md:justify-between">
          <p>
            © 2026 {site.name}. {ui.rights}
          </p>
          <p>
            {site.course.code} · {site.course.name} · {site.studentNoLabel} {site.studentNo}
          </p>
        </div>
      </div>
    </footer>
  );
}
