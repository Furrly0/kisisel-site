"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { FramePlaceholder } from "./FramePlaceholder";

export type StripFrame = { id: string; src: string | null; alt: string; caption: string };

type Props = {
  frames: StripFrame[];
  frameLabel: string;
  pendingLabel: string;
  cta: { href: string; label: string };
};

/** Film şeridinin delikleri (perforasyon): sert duraklı tekrar deseni, gradient değil. */
const sprockets =
  "h-5 bg-[repeating-linear-gradient(90deg,transparent_0_10px,var(--color-night-ink)_10px_22px,transparent_22px_32px)] bg-[length:32px_10px] bg-center bg-repeat-x";

const cell = "w-[72vw] shrink-0 snap-start md:w-[40vw] lg:w-[min(26vw,24rem)]";

/**
 * Kontakt baskı stilinde film şeridi. Masaüstünde scroll ile yatay kayar; mobilde ve
 * reduced-motion'da yerel yatay kaydırma (scroll-snap) kullanılır.
 */
export function FilmStrip({ frames, frameLabel, pendingLabel, cta }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const desktop = useMediaQuery("(min-width: 64rem)");
  const drift = desktop && !reduce;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], ["6%", "-14%"]);

  const number = (index: number) => String(index + 1).padStart(2, "0");

  return (
    <div ref={ref} className={drift ? "overflow-x-clip" : "snap-x snap-mandatory overflow-x-auto pb-4"}>
      <motion.ol style={drift ? { x } : undefined} className="flex w-max bg-night-line px-[clamp(16px,4vw,64px)] lg:px-0">
        {frames.map((frame, index) => (
          <li key={frame.id} className={cell}>
            <div className={sprockets} aria-hidden="true" />
            <figure className="px-3">
              <div className="relative aspect-[4/5] overflow-hidden bg-night-ink">
                {frame.src ? (
                  <Image src={frame.src} alt={frame.alt} fill sizes="(min-width: 64rem) 24rem, 72vw" className="object-cover" />
                ) : (
                  <FramePlaceholder alt={frame.alt} label={pendingLabel} />
                )}
              </div>
              <figcaption className="flex min-h-24 gap-4 py-4 text-sm text-bone-muted">
                <span className="type-timecode shrink-0 pt-1 text-bone">
                  {frameLabel} {number(index)}A
                </span>
                <span>{frame.caption}</span>
              </figcaption>
            </figure>
            <div className={sprockets} aria-hidden="true" />
          </li>
        ))}
        <li className={cell}>
          <div className={sprockets} aria-hidden="true" />
          <div className="px-3">
            <Link
              href={cta.href}
              className="group flex aspect-[4/5] flex-col justify-end bg-cobalt p-6 transition-colors duration-(--dur-fast) hover:bg-cobalt-deep -outline-offset-4 focus-visible:outline-bone"
            >
              <span className="font-display text-[clamp(2rem,4vw,3.5rem)] leading-[0.92] font-bold tracking-[-0.015em] [font-stretch:75%]">{cta.label}</span>
              <ArrowRight
                aria-hidden="true"
                className="mt-6 size-8 transition-transform duration-(--dur-fast) group-hover:translate-x-2 motion-reduce:transition-none"
              />
            </Link>
            <div className="min-h-24" />
          </div>
          <div className={sprockets} aria-hidden="true" />
        </li>
      </motion.ol>
    </div>
  );
}
