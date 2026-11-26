"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useState } from "react";
import { ease } from "@/lib/motion";

type Stop = { title: string; text: string };
type Rail = { label: string; end: string; stops: Stop[] };
type Focus = "both" | "classic" | "right";

export type RailLabels = {
  figureLabel: string;
  focusLabel: string;
  focus: Record<Focus, string>;
  start: string;
  classic: Rail;
  right: Rail;
};

/**
 * Doğru Yol Şeması: aynı başlangıçtan çıkan iki ray. Ray A kesik çizgili, zikzaklı ve dağınık;
 * Ray B tek pirinç hat üzerinde düz ilerler. Odak anahtarı diğer rayı karartır ve seçileni yeniden çizer.
 * Masaüstünde yatay, mobilde dikey hat.
 */
export function RailMap({ labels }: { labels: RailLabels }) {
  const [focus, setFocus] = useState<Focus>("both");
  const reduce = useReducedMotion() ?? false;
  const options: Focus[] = ["both", "classic", "right"];

  return (
    <div>
      <div role="group" aria-label={labels.focusLabel} className="inline-flex max-w-full border border-seam">
        {options.map((key) => {
          const on = focus === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => setFocus(key)}
              className={`type-label relative min-h-11 px-4 -outline-offset-4 transition-colors duration-(--dur-fast) sm:px-6 ${
                on ? "bg-wine text-cream" : "text-cream-muted hover:text-cream"
              }`}
            >
              {labels.focus[key]}
              {on && (
                <motion.span
                  aria-hidden="true"
                  layoutId="ray-odak"
                  transition={{ duration: reduce ? 0 : 0.4, ease: ease.credit }}
                  className="absolute inset-x-0 -bottom-px h-0.5 bg-brass"
                />
              )}
            </button>
          );
        })}
      </div>

      <figure aria-label={labels.figureLabel} className="mt-10 border-t border-seam pt-8 md:mt-12">
        <p className="type-timecode flex items-center gap-3 text-cream-muted">
          <span aria-hidden="true" className="size-2 rotate-45 border border-cream-muted" />
          {labels.start}
        </p>
        <div className="mt-8 grid gap-14 md:gap-16">
          <RailRow rail={labels.classic} kind="classic" dim={focus === "right"} lit={focus === "classic"} reduce={reduce} />
          <RailRow rail={labels.right} kind="right" dim={focus === "classic"} lit={focus === "right"} reduce={reduce} />
        </div>
      </figure>
    </div>
  );
}

function RailRow({
  rail,
  kind,
  dim,
  lit,
  reduce,
}: {
  rail: Rail;
  kind: "classic" | "right";
  dim: boolean;
  lit: boolean;
  reduce: boolean;
}) {
  const right = kind === "right";
  const [code, ...rest] = rail.label.split(" · ");
  const name = rest.join(" · ");
  const stops = [...rail.stops.map((stop) => ({ ...stop, end: false })), { title: rail.end, text: "", end: true }];
  // Seçilince hat yeniden çizilir.
  const drawKey = lit ? "cizim-odak" : "cizim";

  return (
    <motion.section
      aria-label={rail.label}
      initial={false}
      animate={{ opacity: dim ? 0.26 : 1 }}
      transition={{ duration: reduce ? 0.1 : 0.45, ease: ease.credit }}
    >
      <h4 className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className={`type-timecode ${right ? "text-brass" : "text-cream-muted"}`}>{code}</span>
        <span className="type-heading">{name}</span>
      </h4>

      <div className="relative mt-8">
        {/* Hat: mobilde dikey, md+ yatay. Klasik kesik ve soluk, doğru yol düz pirinç. */}
        <motion.span
          key={drawKey}
          aria-hidden="true"
          className={`absolute top-2 bottom-6 left-[7px] w-0 border-l md:top-[7px] md:right-[6%] md:bottom-auto md:left-0 md:h-0 md:w-auto md:border-t md:border-l-0 ${
            right ? "border-brass" : "border-dashed border-cream-muted/55"
          }`}
          initial={reduce ? false : { clipPath: "inset(0% 100% 100% 0%)" }}
          whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
          viewport={{ once: !lit, amount: 0.4 }}
          transition={{ duration: right ? 1.1 : 1.6, ease: right ? ease.credit : "linear" }}
        />
        <ol className={`relative grid gap-7 md:gap-5 ${right ? "md:grid-cols-4" : "md:grid-cols-5"}`}>
          {stops.map((stop, i) => (
            <motion.li
              key={stop.title}
              className={`relative pl-9 md:pt-9 md:pl-0 ${!right && i % 2 === 1 ? "md:translate-y-5" : ""}`}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.5, delay: reduce ? 0 : 0.15 + i * (right ? 0.12 : 0.2), ease: ease.credit }}
            >
              <span
                aria-hidden="true"
                className={`absolute top-1 left-0 size-4 md:top-0 ${
                  stop.end
                    ? right
                      ? "rotate-45 border border-brass bg-brass"
                      : "border border-dashed border-cream-muted/70 bg-velvet"
                    : right
                      ? "rotate-45 border border-brass bg-bordo"
                      : `border border-cream-muted/60 bg-velvet ${i % 2 === 0 ? "rotate-12" : "-rotate-6"}`
                }`}
              />
              {stop.end ? (
                <p className={`type-timecode pt-0.5 ${right ? "text-brass" : "text-cream-muted"}`}>
                  {right ? "→ " : "… "}
                  {stop.title}
                </p>
              ) : (
                <>
                  <p className="type-timecode text-cream-muted" aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <p className={`mt-2 font-display text-lg leading-tight font-semibold [font-stretch:87.5%] ${right ? "text-cream" : "text-cream-muted"}`}>
                    {stop.title}
                  </p>
                  <p className="mt-2 max-w-[28ch] text-[0.9375rem] leading-normal text-cream-muted">{stop.text}</p>
                </>
              )}
            </motion.li>
          ))}
        </ol>
      </div>
    </motion.section>
  );
}
