"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { upper, type Locale } from "@/lib/i18n";
import { duration, ease, stagger } from "@/lib/motion";
import { pageHref } from "@/lib/routes";
import { NAV_CAUGHT_EVENT, NAV_TARGET_ATTR } from "@/lib/scene-nav";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ScrollTimecode } from "./ScrollTimecode";

type HeaderProps = {
  locale: Locale;
  name: string;
  links: { href: string; label: string }[];
  labels: {
    primaryNav: string;
    openMenu: string;
    closeMenu: string;
    menu: string;
    homeLink: string;
    languageSwitcher: string;
  };
};

const trimSlash = (path: string) => path.replace(/\/+$/, "");

export function Header({ locale, name, links, labels }: HeaderProps) {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  // Menü, açıldığı sayfaya bağlıdır: rota değişince kendiliğinden kapalı sayılır.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn === pathname;
  const toggleRef = useRef<HTMLButtonElement>(null);
  const homeHref = pageHref(locale, "");
  const close = () => setOpenedOn(null);
  const homeLabel = upper(links.find((link) => link.href === homeHref)?.label ?? labels.homeLink, locale);
  /** Vizyon sahnesi bu linkleri yakalayabilir: ipucunda görünen ad. */
  const target = (label: string) => ({ [NAV_TARGET_ATTR]: label });

  // Vizyon sahnesi bir gezinmeyi yakalarsa mobil menü kapanır ki sahne görünsün.
  useEffect(() => {
    const onCaught = () => setOpenedOn(null);
    window.addEventListener(NAV_CAUGHT_EVENT, onCaught);
    return () => window.removeEventListener(NAV_CAUGHT_EVENT, onCaught);
  }, []);

  // Ana sayfa yalnızca birebir eşleşir; diğerleri alt sayfalarında da aktif kalır.
  const isActive = (href: string) => {
    const current = trimSlash(pathname);
    const target = trimSlash(href);
    if (href === homeHref) return current === target;
    return current === target || current.startsWith(`${target}/`);
  };

  // Menü açıkken: arka plan etkisiz, scroll kilitli, ESC kapatır.
  useEffect(() => {
    if (!open) return;

    const background = document.querySelectorAll<HTMLElement>("main, footer");
    background.forEach((element) => (element.inert = true));
    document.body.style.overflow = "hidden";

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setOpenedOn(null);
      toggleRef.current?.focus();
    };
    const desktop = window.matchMedia("(min-width: 64rem)");
    const onBreakpoint = () => {
      if (desktop.matches) setOpenedOn(null);
    };

    document.addEventListener("keydown", onKeyDown);
    desktop.addEventListener("change", onBreakpoint);
    return () => {
      background.forEach((element) => (element.inert = false));
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
      desktop.removeEventListener("change", onBreakpoint);
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-seam bg-velvet/92">
      <div className="frame flex h-[calc(var(--header-h)-1px)] items-center justify-between gap-4">
        <div className="flex min-w-0 flex-col justify-center">
          <Link
            href={homeHref}
            {...target(homeLabel)}
            aria-label={`${name} · ${labels.homeLink}`}
            onClick={close}
            className="flex min-h-9 items-center font-display text-xl font-extrabold whitespace-nowrap [font-stretch:75%] lg:min-h-11"
          >
            {upper(name, locale)}
          </Link>
          <ScrollTimecode className="lg:hidden" />
        </div>

        <div className="flex items-center gap-2 lg:gap-6">
          <nav aria-label={labels.primaryNav} className="hidden lg:block">
            <ul className="flex items-center gap-4 xl:gap-8">
              {links.map((link) => {
                const active = isActive(link.href);
                return (
                  <li key={link.href}>
                    <Link
                      href={link.href}
                      {...target(upper(link.label, locale))}
                      aria-current={active ? "page" : undefined}
                      className={`type-label relative flex min-h-11 min-w-11 items-center justify-center transition-colors duration-(--dur-fast) hover:text-brass ${active ? "text-cream" : "text-cream-muted"}`}
                    >
                      {upper(link.label, locale)}
                      {active && (
                        <span aria-hidden="true" className="absolute inset-x-0 bottom-1 h-0.5 bg-bordo" />
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <LanguageSwitcher locale={locale} label={labels.languageSwitcher} />

          <button
            ref={toggleRef}
            type="button"
            aria-expanded={open}
            aria-controls="mobil-menu"
            aria-label={open ? labels.closeMenu : labels.openMenu}
            onClick={() => setOpenedOn(open ? null : pathname)}
            className="-mr-2 flex size-11 cursor-pointer items-center justify-center transition-colors duration-(--dur-fast) hover:text-brass lg:hidden"
          >
            {open ? <X aria-hidden="true" /> : <Menu aria-hidden="true" />}
          </button>
        </div>
      </div>

      <div id="mobil-menu" className="lg:hidden">
        <AnimatePresence>
          {open && (
            <motion.nav
              aria-label={labels.menu}
              className="fixed inset-x-0 top-(--header-h) h-[calc(100dvh-var(--header-h))] overflow-y-auto bg-velvet"
              initial={reduceMotion ? { opacity: 0 } : { clipPath: "inset(0% 0% 100% 0%)" }}
              animate={reduceMotion ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)" }}
              exit={reduceMotion ? { opacity: 0 } : { clipPath: "inset(0% 0% 100% 0%)" }}
              transition={{ duration: reduceMotion ? duration.reduced : duration.base, ease: ease.cut }}
            >
              <ul className="frame flex min-h-full flex-col justify-center gap-1 py-8">
                {links.map((link, index) => {
                  const active = isActive(link.href);
                  return (
                    <li key={link.href} className="overflow-hidden">
                      <motion.div
                        initial={reduceMotion ? false : { y: "100%" }}
                        animate={{ y: "0%" }}
                        transition={{ duration: duration.base, ease: ease.credit, delay: 0.15 + index * stagger }}
                      >
                        {/* Üst boşluk, satır maskesinin İ noktasını ve Ğ işaretini kesmesini önler. */}
                        <Link
                          href={link.href}
                          {...target(upper(link.label, locale))}
                          aria-current={active ? "page" : undefined}
                          onClick={close}
                          className={`type-display-lg inline-block pt-[0.18em] pb-[0.2em] -outline-offset-2 ${active ? "text-cream" : "text-cream-muted"}`}
                        >
                          <span className={active ? "border-b-4 border-bordo" : undefined}>
                            {upper(link.label, locale)}
                          </span>
                        </Link>
                      </motion.div>
                    </li>
                  );
                })}
              </ul>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
