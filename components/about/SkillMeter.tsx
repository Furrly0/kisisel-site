"use client";

import { animate, motion, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { ease } from "@/lib/motion";

type Props = { percent: number; label: string; percentText: string; delay?: number; children: React.ReactNode };

/**
 * Yetenek satırı: ad, sayaçlı yüzde ve görünüme girince 0'dan değere dolan 2px bordo dolgu.
 * Ekran okuyucu için değer `role="progressbar"` + `aria-valuenow` ile sabittir.
 */
export function SkillMeter({ percent, label, percentText, delay = 0, children }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) return;
    if (reduce) {
      setCount(percent);
      return;
    }
    const controls = animate(0, percent, {
      duration: 1.4,
      delay,
      ease: ease.credit,
      onUpdate: (value) => setCount(Math.round(value)),
    });
    return () => controls.stop();
  }, [inView, reduce, percent, delay]);

  const format = (n: number) => percentText.replace("{n}", String(n));

  return (
    <div ref={ref}>
      <div className="flex items-end justify-between gap-6">
        <span className="type-heading max-w-[28ch]">{children}</span>
        <span
          aria-hidden="true"
          className="shrink-0 font-display text-[clamp(1.5rem,3vw,2.25rem)] leading-none font-semibold tabular-nums [font-stretch:87.5%]"
        >
          {format(count)}
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
        aria-valuetext={format(percent)}
        className="mt-5 h-0.5 bg-seam"
      >
        <motion.div
          className="h-full origin-left bg-bordo"
          initial={{ scaleX: 0 }}
          animate={{ scaleX: inView ? percent / 100 : 0 }}
          transition={{ duration: reduce ? 0 : 1.4, delay: reduce ? 0 : delay, ease: ease.credit }}
        />
      </div>
    </div>
  );
}
