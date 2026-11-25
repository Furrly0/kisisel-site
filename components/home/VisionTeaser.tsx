"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useRef } from "react";

type Props = { href: string; kicker: string; label: string };

const panel =
  "absolute inset-y-0 w-1/2 transition-transform duration-(--dur-scene) ease-cut motion-reduce:duration-0";

/**
 * Vizyon perdesine giriş. Scroll ile iki perde paneli aralanır, arkadaki kobalt astar
 * görünür; hover/odakta perde tamamen açılır. Hakkımda'daki Vizyon sahnesinin habercisi.
 */
export function VisionTeaser({ href, kicker, label }: Props) {
  const ref = useRef<HTMLAnchorElement>(null);
  const reduce = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "center center"] });
  const leftX = useTransform(scrollYProgress, [0, 1], ["0%", "-16%"]);
  const rightX = useTransform(scrollYProgress, [0, 1], ["0%", "16%"]);

  return (
    <Link
      ref={ref}
      href={href}
      className="group relative block h-[clamp(18rem,56vh,34rem)] overflow-hidden bg-cobalt -outline-offset-4 focus-visible:outline-bone"
    >
      <motion.span aria-hidden="true" style={reduce ? undefined : { x: leftX }} className="absolute inset-0">
        <span
          className={`${panel} left-0 border-r border-night-line bg-[linear-gradient(90deg,#0a0d14,#05070b)] group-hover:-translate-x-full group-focus-visible:-translate-x-full`}
        />
      </motion.span>
      <motion.span aria-hidden="true" style={reduce ? undefined : { x: rightX }} className="absolute inset-0">
        <span
          className={`${panel} right-0 border-l border-night-line bg-[linear-gradient(270deg,#0a0d14,#05070b)] group-hover:translate-x-full group-focus-visible:translate-x-full`}
        />
      </motion.span>

      <span className="frame relative flex h-full flex-col justify-between py-8 xl:py-12">
        <span className="type-timecode text-bone">{kicker}</span>
        <span className="flex items-end justify-between gap-6">
          <span className="type-display-lg max-w-[12ch]">{label}</span>
          <ArrowRight
            aria-hidden="true"
            className="mb-[0.4em] size-10 shrink-0 transition-transform duration-(--dur-fast) group-hover:translate-x-2 motion-reduce:transition-none xl:size-14"
          />
        </span>
      </span>
    </Link>
  );
}
