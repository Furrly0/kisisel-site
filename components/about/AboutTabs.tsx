"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { duration, ease } from "@/lib/motion";
import { NAV_TARGET_ATTR } from "@/lib/scene-nav";

export type AboutTab = { id: string; label: string; panel: React.ReactNode };

/**
 * Hakkımda bölümleri arasında etkileşimli geçiş (ARIA tabs). Tüm paneller statik HTML'de
 * bulunur, yalnızca aktif olan görünür. Geçiş kurgu kesmesidir: yeni panel soldan sağa
 * silinerek açılır. URL hash'i (#vizyon gibi) ilgili sekmeyi açar.
 */
export function AboutTabs({ tabs, label }: { tabs: AboutTab[]; label: string }) {
  const [active, setActive] = useState(0);
  // 0 = ilk render (SSR ile aynı, animasyonsuz). Her geçişte artar ve paneli yeniden oynatır.
  const [take, setTake] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const reduce = useReducedMotion();
  const ids = tabs.map((tab) => tab.id).join(",");

  useEffect(() => {
    const list = ids.split(",");
    const sync = () => {
      const index = list.indexOf(decodeURIComponent(window.location.hash.slice(1)));
      if (index < 0) return;
      setActive(index);
      setTake((n) => n + 1);
      requestAnimationFrame(() => rootRef.current?.scrollIntoView({ block: "start" }));
    };
    sync();
    window.addEventListener("hashchange", sync);
    return () => window.removeEventListener("hashchange", sync);
  }, [ids]);

  const select = (index: number, focus = false) => {
    if (index === active) return;
    setActive(index);
    setTake((n) => n + 1);
    window.history.replaceState(null, "", `#${tabs[index].id}`);
    const tab = tabRefs.current[index];
    if (focus) tab?.focus();
    tab?.scrollIntoView({ block: "nearest", inline: "nearest" });
    // Sekme çubuğu yapışıkken panel başına dön ki yeni sahne baştan izlensin.
    const root = rootRef.current;
    if (root && root.getBoundingClientRect().top < 0) {
      root.scrollIntoView({ block: "start", behavior: reduce ? "auto" : "smooth" });
    }
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    const last = tabs.length - 1;
    const next =
      event.key === "ArrowRight" ? (active === last ? 0 : active + 1)
      : event.key === "ArrowLeft" ? (active === 0 ? last : active - 1)
      : event.key === "Home" ? 0
      : event.key === "End" ? last
      : null;
    if (next === null) return;
    event.preventDefault();
    select(next, true);
  };

  const enter = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: duration.reduced } }
    : {
        initial: { clipPath: "inset(0% 100% 0% 0%)" },
        animate: { clipPath: "inset(0% 0% 0% 0%)" },
        transition: { duration: 0.7, ease: ease.cut },
      };

  return (
    <div ref={rootRef}>
      <div className="sticky top-(--header-h) z-30 border-y border-seam bg-velvet">
        <div className="frame">
          <div
            role="tablist"
            aria-label={label}
            onKeyDown={onKeyDown}
            className="-mx-4 flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
          >
            {tabs.map((tab, index) => {
              const selected = index === active;
              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`sekme-${tab.id}`}
                  type="button"
                  role="tab"
                  aria-selected={selected}
                  aria-controls={tab.id}
                  {...{ [NAV_TARGET_ATTR]: tab.label }}
                  tabIndex={selected ? 0 : -1}
                  onClick={() => select(index)}
                  className={`relative flex min-h-14 shrink-0 items-center gap-3 px-4 -outline-offset-4 transition-colors duration-(--dur-fast) xl:min-h-16 ${
                    selected ? "text-cream" : "text-cream-muted hover:text-cream"
                  }`}
                >
                  <span className="type-timecode">{String(index + 1).padStart(2, "0")}</span>
                  <span className="type-label whitespace-nowrap">{tab.label}</span>
                  {selected && (
                    <motion.span
                      aria-hidden="true"
                      layoutId="hakkimda-sekme-cizgi"
                      transition={{ duration: reduce ? 0 : 0.45, ease: ease.credit }}
                      className="absolute inset-x-4 -bottom-px h-0.5 bg-bordo"
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {tabs.map((tab, index) => {
        const selected = index === active;
        return (
          <section
            key={tab.id}
            id={tab.id}
            role="tabpanel"
            aria-labelledby={`sekme-${tab.id}`}
            hidden={!selected}
            tabIndex={0}
            className="-outline-offset-4"
          >
            <motion.div
              key={selected ? `sahne-${take}` : "bekliyor"}
              {...(selected && take > 0 ? enter : { initial: false })}
            >
              {tab.panel}
            </motion.div>
          </section>
        );
      })}
    </div>
  );
}
