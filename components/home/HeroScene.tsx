"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { useRef } from "react";
import { duration, ease, stagger } from "@/lib/motion";
import { useMediaQuery } from "@/lib/useMediaQuery";

type HeroProps = {
  slate: string;
  first: string;
  last: string;
  lead: string;
  meta: string[];
  actions: React.ReactNode;
};

/**
 * SAHNE 01: Ekran genişliğinde isim. Masaüstünde Archivo `wdth` ekseni scroll ile 62→100
 * açılır ("nefes alan başlık"); mobilde 75'te sabittir. Kobalt şerit ikinci satırın
 * arkasından tam genişlikte keser.
 */
export function HeroScene({ slate, first, last, lead, meta, actions }: HeroProps) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();
  const desktop = useMediaQuery("(min-width: 64rem)");
  const breathe = desktop && !reduce;

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const fontStretch = useTransform(scrollYProgress, [0, 0.6], [62, 100], { clamp: true });
  const stretch = useTransform(fontStretch, (value) => `${value}%`);
  // Şerit, isim genişlerken hafifçe aşağı iner: katman hissi.
  const stripY = useTransform(scrollYProgress, [0, 0.6], ["0em", "0.06em"]);

  const rise = (index: number) =>
    reduce
      ? { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { duration: duration.reduced } }
      : {
          initial: { y: "105%" },
          animate: { y: "0%" },
          transition: { duration: duration.scene, ease: ease.credit, delay: 0.1 + index * stagger * 2 },
        };

  const nameStyle = breathe ? { fontStretch: stretch } : undefined;
  const nameClass =
    "block whitespace-nowrap [font-stretch:75%] lg:[font-stretch:62%] lg:motion-reduce:[font-stretch:100%]";

  return (
    <section
      ref={ref}
      aria-labelledby="sahne-acilis"
      className="relative flex min-h-[calc(100svh-var(--header-h))] flex-col overflow-x-clip pt-10 pb-16 lg:pt-14 xl:pb-24"
    >
      <p className="frame type-timecode text-bone-muted">{slate}</p>

      <h1
        id="sahne-acilis"
        className="frame mt-auto pt-16 font-display text-[22vw] leading-[0.86] font-extrabold tracking-[-0.02em] md:text-[19vw] xl:text-[min(18vw,16.5rem)]"
      >
        <span className="block overflow-hidden pt-[0.06em]">
          <motion.span {...rise(0)} style={nameStyle} className={nameClass}>
            {first}
          </motion.span>
        </span>{" "}
        <span className="relative block text-right">
          <motion.span
            aria-hidden="true"
            style={reduce ? undefined : { y: stripY }}
            className="absolute top-[0.42em] left-[calc(50%-50vw)] h-[0.3em] w-screen bg-cobalt"
            initial={reduce ? { opacity: 0 } : { clipPath: "inset(0% 100% 0% 0%)" }}
            animate={reduce ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)" }}
            transition={{ duration: reduce ? duration.reduced : duration.scene, ease: ease.cut, delay: reduce ? 0 : 0.45 }}
          />
          <span className="relative block overflow-hidden pt-[0.06em]">
            <motion.span {...rise(1)} style={nameStyle} className={nameClass}>
              {last}
            </motion.span>
          </span>
        </span>
      </h1>

      <motion.div
        className="frame mt-10 grid gap-8 md:grid-cols-8 md:gap-x-6 xl:mt-14 xl:grid-cols-12"
        initial={reduce ? { opacity: 0 } : { opacity: 0, y: 24 }}
        animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
        transition={{ duration: reduce ? duration.reduced : duration.base, ease: ease.credit, delay: reduce ? 0 : 0.9 }}
      >
        <div className="md:col-span-5 xl:col-span-6">
          <p className="max-w-[30ch] font-display text-[clamp(1.375rem,2.6vw,2rem)] leading-[1.15] font-semibold [font-stretch:87.5%]">
            {lead}
          </p>
          <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-2">{actions}</div>
        </div>
        <ul className="border-l border-night-line pl-6 text-bone-muted md:col-span-3 md:self-end xl:col-span-4 xl:col-start-9">
          {meta.map((line) => (
            <li key={line} className="py-1">
              {line}
            </li>
          ))}
        </ul>
      </motion.div>
    </section>
  );
}
