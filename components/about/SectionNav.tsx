"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ease } from "@/lib/motion";
import { bypassSceneHolds } from "@/lib/scene-hold";

export type SectionLink = { id: string; label: string };

/** Yapışkan çubuğun altında kalan pay: bölüm başı header + çubuk altına hizalanır. */
const stickyOffset = () => {
  const style = getComputedStyle(document.documentElement);
  const rem = parseFloat(style.fontSize) || 16;
  const read = (name: string) => {
    const probe = document.createElement("div");
    probe.style.cssText = `position:absolute;visibility:hidden;height:var(${name})`;
    document.body.appendChild(probe);
    const h = probe.offsetHeight;
    probe.remove();
    return h;
  };
  return read("--header-h") + read("--tabbar-h") || 8 * rem;
};

/**
 * Hakkımda hızlı geçiş çubuğu. Bölümler gizlenmez; tüm sayfa tek dikey akıştır.
 * Linke tıklamak ilgili #id'ye yumuşakça kaydırır (reduced-motion'da anında), kaydırdıkça
 * görünümdeki bölüm vurgulanır (scroll-spy). Gezinme hiçbir zaman engellenmez.
 */
export function SectionNav({ links, label }: { links: SectionLink[]; label: string }) {
  const reduce = useReducedMotion() ?? false;
  const [active, setActive] = useState(0);
  const barRef = useRef<HTMLDivElement>(null);
  const linkRefs = useRef<(HTMLAnchorElement | null)[]>([]);
  const ids = links.map((link) => link.id).join(",");

  /* Scroll-spy: üst çizginin (çubuk altı + ekranın ~%30'u) geçtiği son bölüm aktiftir. */
  useEffect(() => {
    const list = ids.split(",");
    let frame = 0;
    let offset = stickyOffset();
    const update = () => {
      frame = 0;
      const line = offset + window.innerHeight * 0.3;
      let current = 0;
      list.forEach((id, index) => {
        const el = document.getElementById(id);
        if (el && el.getBoundingClientRect().top <= line) current = index;
      });
      // Sayfanın dibinde son bölüm her zaman aktif.
      if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4) current = list.length - 1;
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      offset = stickyOffset();
      onScroll();
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
    };
  }, [ids]);

  /* Aktif link dar ekranda çubuk içinde görünür kalsın (yalnızca yatay; sayfa kaydırılmaz). */
  useEffect(() => {
    const bar = barRef.current;
    const link = linkRefs.current[active];
    if (!bar || !link) return;
    const left = link.offsetLeft - (bar.clientWidth - link.offsetWidth) / 2;
    bar.scrollTo({ left, behavior: reduce ? "auto" : "smooth" });
  }, [active, reduce]);

  const go = (event: React.MouseEvent<HTMLAnchorElement>, index: number) => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const el = document.getElementById(links[index].id);
    if (!el) return;
    event.preventDefault();
    // Programatik geçiş: sahne beklemeleri anında iptal.
    bypassSceneHolds();
    const top = window.scrollY + el.getBoundingClientRect().top - stickyOffset() + 1;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    window.history.replaceState(null, "", `#${links[index].id}`);
    setActive(index);
  };

  return (
    <nav aria-label={label} className="sticky top-(--header-h) z-30 border-y border-seam bg-velvet">
      <div className="frame">
        <div ref={barRef} className="-mx-4 flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {links.map((link, index) => {
            const current = index === active;
            return (
              <a
                key={link.id}
                ref={(el) => {
                  linkRefs.current[index] = el;
                }}
                href={`#${link.id}`}
                aria-current={current ? "location" : undefined}
                onClick={(event) => go(event, index)}
                className={`relative flex min-h-14 shrink-0 items-center gap-3 px-4 -outline-offset-4 transition-colors duration-(--dur-fast) xl:min-h-16 ${
                  current ? "text-cream" : "text-cream-muted hover:text-cream"
                }`}
              >
                <span className={`type-timecode ${current ? "text-brass" : ""}`}>{String(index + 1).padStart(2, "0")}</span>
                <span className="type-label whitespace-nowrap">{link.label}</span>
                {current && (
                  <motion.span
                    aria-hidden="true"
                    layoutId="hakkimda-bolum-cizgi"
                    transition={{ duration: reduce ? 0 : 0.45, ease: ease.credit }}
                    className="absolute inset-x-4 -bottom-px h-0.5 bg-bordo"
                  />
                )}
              </a>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
