"use client";

import { motion, useReducedMotion } from "framer-motion";
import { duration, ease } from "@/lib/motion";

type Props = { children: React.ReactNode; className?: string; delay?: number };

const viewport = { once: true, margin: "0px 0px -12% 0px" } as const;

/** Alttan yumuşak giriş. Reduced-motion: 200ms opaklık. */
export function Reveal({ children, className, delay = 0 }: Props) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { opacity: 0, y: 32 }}
      whileInView={reduce ? { opacity: 1 } : { opacity: 1, y: 0 }}
      viewport={viewport}
      transition={{ duration: reduce ? duration.reduced : duration.base, ease: ease.credit, delay: reduce ? 0 : delay }}
    >
      {children}
    </motion.div>
  );
}

/** Jenerik girişi: satır maskesinin altından yukarı kayar. */
export function LineRise({ children, className, delay = 0 }: Props) {
  const reduce = useReducedMotion();
  return (
    // Dikey boşluk, maskenin İ noktasını ve Ğ işaretini kesmesini önler.
    <span className={`block overflow-hidden pt-[0.14em] pb-[0.06em] ${className ?? ""}`}>
      <motion.span
        className="block"
        initial={reduce ? { opacity: 0 } : { y: "105%" }}
        whileInView={reduce ? { opacity: 1 } : { y: "0%" }}
        viewport={viewport}
        transition={{ duration: reduce ? duration.reduced : duration.base, ease: ease.credit, delay: reduce ? 0 : delay }}
      >
        {children}
      </motion.span>
    </span>
  );
}

/** Kurgu kesmesi: soldan sağa clip-path silinmesi. */
export function Wipe({ children, className, delay = 0 }: Props) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? { opacity: 0 } : { clipPath: "inset(0% 100% 0% 0%)" }}
      whileInView={reduce ? { opacity: 1 } : { clipPath: "inset(0% 0% 0% 0%)" }}
      viewport={viewport}
      transition={{ duration: reduce ? duration.reduced : duration.scene, ease: ease.cut, delay: reduce ? 0 : delay }}
    >
      {children}
    </motion.div>
  );
}
