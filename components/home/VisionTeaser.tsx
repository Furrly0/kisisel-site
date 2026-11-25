"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef } from "react";

type Props = { href: string; kicker: string; label: string };

/**
 * Vizyon sahnesinin habercisi: 2.39:1 sinema karesi içinde boş salon. Scroll ile kamera
 * ekrana doğru hafifçe yaklaşır; hover/odakta pirinç çerçeve belirginleşir. Düz renk blok yok.
 */
export function VisionTeaser({ href, kicker, label }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const scale = useTransform(scrollYProgress, [0, 1], [1.02, 1.14]);

  return (
    <div className="frame">
      <Link
        ref={ref}
        href={href}
        className="group relative block aspect-[4/5] overflow-hidden border border-seam transition-colors duration-(--dur-fast) hover:border-brass/70 focus-visible:border-brass/70 md:aspect-[2.39/1]"
      >
        <motion.span aria-hidden="true" className="absolute inset-0 block origin-[50%_40%]" style={reduce ? undefined : { scale }}>
          <Image src="/images/ui/salon.webp" alt="" fill sizes="(min-width: 90rem) 1440px, 100vw" className="object-cover" />
        </motion.span>
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[linear-gradient(0deg,rgb(13_10_11/0.92),rgb(13_10_11/0.1)_55%,rgb(13_10_11/0.35))]"
        />

        <span className="relative flex h-full flex-col justify-between p-5 md:p-8 xl:p-10">
          <span className="type-timecode text-cream-muted">{kicker}</span>
          <span className="flex items-end justify-between gap-6 border-t border-brass/40 pt-5">
            <span className="type-display-lg">{label}</span>
            <ArrowRight
              aria-hidden="true"
              className="mb-[0.4em] size-8 shrink-0 text-brass transition-transform duration-(--dur-fast) group-hover:translate-x-2 motion-reduce:transition-none xl:size-12"
            />
          </span>
        </span>
      </Link>
    </div>
  );
}
