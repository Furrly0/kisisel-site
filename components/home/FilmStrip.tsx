"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";
import { isPortrait, RATIO_CLASS, type FrameRatio } from "@/lib/frame-ratio";
import { useMediaQuery } from "@/lib/useMediaQuery";
import { FramePlaceholder } from "./FramePlaceholder";

export type StripFrame = { id: string; src: string | null; alt: string; ratio: FrameRatio };

type Props = {
  frames: StripFrame[];
  frameLabel: string;
  pendingLabel: string;
};

/** Film şeridinin delikleri (perforasyon): sert duraklı tekrar deseni, gradient değil. */
const sprockets =
  "h-5 bg-[repeating-linear-gradient(90deg,transparent_0_10px,var(--color-velvet)_10px_22px,transparent_22px_32px)] bg-[length:32px_10px] bg-center bg-repeat-x";

/**
 * Şerit yüksekliği sabit, genişlik her karenin gerçek oranından gelir: dikey 3:4 dar, yatay 4:3 geniş durur,
 * hiçbiri başka bir kutuya sıkıştırılmaz. 375px'te yatay kare de ekrana sığar (72vw × 4/3 = 96vw).
 */
const cell = "shrink-0 snap-start";
const frameHeight = "h-[72vw] md:h-[44vw] lg:h-[min(30vw,28rem)]";

/**
 * Kontakt baskı stilinde sade film şeridi (yalnızca kare ve numara). Masaüstünde scroll ile yatay kayar; mobilde ve
 * reduced-motion'da yerel yatay kaydırma (scroll-snap) kullanılır.
 */
export function FilmStrip({ frames, frameLabel, pendingLabel }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const desktop = useMediaQuery("(min-width: 64rem)");
  const drift = desktop && !reduce;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const x = useTransform(scrollYProgress, [0, 1], ["6%", "-14%"]);

  const number = (index: number) => String(index + 1).padStart(2, "0");

  return (
    <div ref={ref} className={drift ? "overflow-x-clip" : "snap-x snap-mandatory overflow-x-auto pb-4"}>
      <motion.ol style={drift ? { x } : undefined} className="flex w-max bg-seam px-[clamp(16px,4vw,64px)] lg:px-0">
        {frames.map((frame, index) => (
          <li key={frame.id} className={cell}>
            <div className={sprockets} aria-hidden="true" />
            <figure className="px-3">
              <div className={`relative overflow-hidden bg-velvet ${frameHeight} ${RATIO_CLASS[frame.ratio]}`}>
                {frame.src ? (
                  <Image
                    src={frame.src}
                    alt={frame.alt}
                    fill
                    sizes="(min-width: 64rem) 38rem, 96vw"
                    className={`object-cover ${isPortrait(frame.ratio) ? "object-top" : "object-center"}`}
                  />
                ) : (
                  <FramePlaceholder alt={frame.alt} label={pendingLabel} />
                )}
              </div>
              <figcaption className="type-timecode py-3 text-cream-muted">
                {frameLabel} {number(index)}A
              </figcaption>
            </figure>
            <div className={sprockets} aria-hidden="true" />
          </li>
        ))}
      </motion.ol>
    </div>
  );
}
