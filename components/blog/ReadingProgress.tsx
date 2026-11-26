"use client";

import { motion, useScroll } from "framer-motion";
import { useRef } from "react";

/**
 * Header'ın hemen altında 2px bordo okuma çizgisi. Yazının başından sonuna scroll'u izler.
 * Dekoratif bir göstergedir; hareketi kullanıcının kendi scroll'una birebir bağlı olduğu için reduced-motion'da da kalır.
 */
export function ReadingProgress({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });

  return (
    <>
      <motion.div
        aria-hidden="true"
        style={{ scaleX: scrollYProgress }}
        className="fixed inset-x-0 top-(--header-h) z-40 h-0.5 origin-left bg-bordo"
      />
      <div ref={ref}>{children}</div>
    </>
  );
}
