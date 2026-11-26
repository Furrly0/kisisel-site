"use client";

import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import Image from "next/image";
import { FramePlaceholder } from "@/components/home/FramePlaceholder";
import { useMediaQuery } from "@/lib/useMediaQuery";

type Props = { src: string | null; alt: string; label: string; pendingLabel: string; name: string };

const spring = { stiffness: 160, damping: 20, mass: 0.6 };
const corner = "pointer-events-none absolute size-4 border-cream-muted";

/**
 * Vesikalık kartı: keskin 4:5 kare, dışında kesim işaretleri. Hassas imleçte hover ile
 * en fazla 6° 3D tilt ve imleci izleyen %8 cream ışık lekesi (DESIGN.md istisnası).
 * Dokunmatik ve reduced-motion'da tilt kapalı.
 */
export function Portrait({ src, alt, label, pendingLabel, name }: Props) {
  const reduce = useReducedMotion();
  const finePointer = useMediaQuery("(hover: hover) and (pointer: fine)");
  const tilt = finePointer && !reduce;

  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const glow = useMotionValue(0);
  const rotateX = useSpring(useTransform(py, [0, 1], [6, -6]), spring);
  const rotateY = useSpring(useTransform(px, [0, 1], [-6, 6]), spring);
  const lightOpacity = useSpring(glow, spring);
  const lx = useTransform(px, (v) => `${v * 100}%`);
  const ly = useTransform(py, (v) => `${v * 100}%`);
  const light = useMotionTemplate`radial-gradient(circle at ${lx} ${ly}, rgb(243 244 246 / 0.08), transparent 55%)`;

  const onMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!tilt) return;
    const rect = event.currentTarget.getBoundingClientRect();
    px.set((event.clientX - rect.left) / rect.width);
    py.set((event.clientY - rect.top) / rect.height);
    glow.set(1);
  };
  const onLeave = () => {
    px.set(0.5);
    py.set(0.5);
    glow.set(0);
  };

  return (
    <figure className="relative">
      <div className="relative [perspective:900px]" onPointerMove={onMove} onPointerLeave={onLeave}>
        <motion.div
          style={tilt ? { rotateX, rotateY } : undefined}
          className="relative aspect-[4/5] overflow-hidden border border-seam bg-wine [transform-style:preserve-3d]"
        >
          {src ? (
            <Image src={src} alt={alt} fill priority sizes="(min-width: 80rem) 32vw, (min-width: 48rem) 45vw, 100vw" className="object-cover object-top" />
          ) : (
            <FramePlaceholder alt={alt} label={pendingLabel} />
          )}
          {tilt && (
            <motion.span
              aria-hidden="true"
              style={{ backgroundImage: light, opacity: lightOpacity }}
              className="pointer-events-none absolute inset-0"
            />
          )}
        </motion.div>
        {/* Kesim işaretleri: kare film negatifinden kesilmiş gibi */}
        <span aria-hidden="true" className={`${corner} -top-3 -left-3 border-t border-l`} />
        <span aria-hidden="true" className={`${corner} -top-3 -right-3 border-t border-r`} />
        <span aria-hidden="true" className={`${corner} -bottom-3 -left-3 border-b border-l`} />
        <span aria-hidden="true" className={`${corner} -right-3 -bottom-3 border-r border-b`} />
      </div>
      <figcaption className="type-timecode mt-6 flex justify-between gap-4 text-cream-muted">
        <span>{label}</span>
        <span>{name}</span>
      </figcaption>
    </figure>
  );
}
