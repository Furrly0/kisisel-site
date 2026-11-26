"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { FramePlaceholder } from "@/components/home/FramePlaceholder";
import { Reveal, Wipe } from "@/components/motion/Reveal";
import type { GalleryFrame } from "@/lib/assets";
import { isPortrait, RATIO_CLASS } from "@/lib/frame-ratio";
import { duration, ease } from "@/lib/motion";

export type GalleryLabels = {
  frame: string;
  pending: string;
  list: string;
  open: string;
  close: string;
  prev: string;
  next: string;
  lightbox: string;
  hint: string;
};

/**
 * Sergi duvarı ritmi: 2 sütunlu dergi düzeni, sağ sütun aşağı kaydırılmış. Yalnızca hücre yerleşimi burada;
 * çerçeve oranı her karenin gerçek yönünden gelir (content › gallery.items[].aspect).
 */
const LAYOUT = [
  "md:col-span-4 xl:col-span-5",
  "md:col-span-4 md:mt-24 xl:col-span-5 xl:col-start-8 xl:mt-40",
  "md:col-span-4 xl:col-span-6 xl:-mt-16",
  "md:col-span-4 md:mt-24 xl:col-span-4 xl:col-start-8 xl:mt-8",
];

const pad = (n: number) => String(n).padStart(2, "0");
const code = (label: string, index: number) => `${label} ${pad(index + 1)}A`;

/** Film perforasyonu: sert duraklı tekrar deseni (gradient geçiş değil). */
const sprockets =
  "h-4 bg-[repeating-linear-gradient(90deg,transparent_0_10px,var(--color-seam)_10px_22px,transparent_22px_32px)] bg-[length:32px_8px] bg-center bg-repeat-x";

export function GalleryExhibit({ frames, labels }: { frames: GalleryFrame[]; labels: GalleryLabels }) {
  const [active, setActive] = useState<number | null>(null);
  const triggers = useRef<(HTMLButtonElement | null)[]>([]);

  // Kapanınca odak, en son görüntülenen karenin tetikleyicisine döner.
  const close = useCallback(() => {
    const last = active;
    setActive(null);
    if (last !== null) requestAnimationFrame(() => triggers.current[last]?.focus());
  }, [active]);

  return (
    <>
      <ul aria-label={labels.list} className="grid gap-16 md:grid-cols-8 md:gap-x-6 xl:grid-cols-12 xl:gap-y-20">
        {frames.map((frame, index) => {
          const cell = LAYOUT[index % LAYOUT.length];
          return (
            <li key={frame.id} className={cell}>
              <figure className="group">
                <Reveal className="type-timecode mb-3 flex items-baseline justify-between text-cream-muted">
                  <span className="text-brass">{code(labels.frame, index)}</span>
                  <span aria-hidden="true">{frame.ratio}</span>
                </Reveal>
                <Wipe delay={0.08 * (index % 2)}>
                  <button
                    ref={(node) => {
                      triggers.current[index] = node;
                    }}
                    type="button"
                    aria-haspopup="dialog"
                    aria-label={`${labels.open}: ${code(labels.frame, index)}, ${frame.alt}`}
                    onClick={() => setActive(index)}
                    className={`relative block w-full cursor-zoom-in overflow-hidden border border-seam bg-velvet p-0 transition-colors duration-(--dur-fast) group-hover:border-brass focus-visible:border-brass ${RATIO_CLASS[frame.ratio]}`}
                  >
                    <span className="absolute inset-0 block transition-transform duration-(--dur-scene) ease-credit group-hover:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                      {frame.src ? (
                        <Image
                          src={frame.src}
                          alt={frame.alt}
                          fill
                          sizes="(min-width: 80rem) 46vw, (min-width: 48rem) 50vw, 100vw"
                          className={`object-cover ${isPortrait(frame.ratio) ? "object-top" : "object-center"}`}
                        />
                      ) : (
                        <FramePlaceholder alt={frame.alt} label={labels.pending} />
                      )}
                    </span>
                  </button>
                </Wipe>
                <Reveal delay={0.1}>
                  <figcaption className="mt-4 flex gap-4 border-t border-seam pt-4 text-cream-muted transition-colors duration-(--dur-fast) group-hover:text-cream">
                    <span aria-hidden="true" className="type-timecode pt-1.5">
                      {pad(index + 1)}
                    </span>
                    <span className="flex max-w-[48ch] flex-col gap-1">
                      <span className="type-label text-cream">{frame.title}</span>
                      <span>{frame.caption}</span>
                    </span>
                  </figcaption>
                </Reveal>
              </figure>
            </li>
          );
        })}
      </ul>

      {active !== null && (
        <Lightbox frames={frames} index={active} labels={labels} onChange={setActive} onClose={close} />
      )}
    </>
  );
}

function Lightbox({
  frames,
  index,
  labels,
  onChange,
  onClose,
}: {
  frames: GalleryFrame[];
  index: number;
  labels: GalleryLabels;
  onChange: (index: number) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion() ?? false;
  const [direction, setDirection] = useState(1);
  const touchX = useRef<number | null>(null);
  const total = frames.length;
  const frame = frames[index];

  const go = useCallback(
    (step: number) => {
      setDirection(step);
      onChange((index + step + total) % total);
    },
    [index, total, onChange],
  );

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    const root = document.documentElement;
    const previous = root.style.overflow;
    root.style.overflow = "hidden";
    return () => {
      root.style.overflow = previous;
      if (dialog.open) dialog.close();
    };
  }, []);

  const shift = reduce ? 0 : 40 * direction;

  return (
    <dialog
      ref={ref}
      aria-label={`${labels.lightbox}: ${code(labels.frame, index)}`}
      onCancel={(event) => {
        event.preventDefault();
        onClose();
      }}
      onKeyDown={(event) => {
        if (event.key === "ArrowRight") {
          event.preventDefault();
          go(1);
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          go(-1);
        }
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      onTouchStart={(event) => {
        touchX.current = event.touches[0]?.clientX ?? null;
      }}
      onTouchEnd={(event) => {
        const start = touchX.current;
        const end = event.changedTouches[0]?.clientX;
        touchX.current = null;
        if (start === null || end === undefined || Math.abs(end - start) < 48) return;
        go(end < start ? 1 : -1);
      }}
      className="m-0 h-dvh max-h-none w-full max-w-none overflow-hidden bg-velvet p-0 text-cream backdrop:bg-velvet"
    >
      <div className="frame flex h-full flex-col py-4 md:py-6">
        <header className="flex items-center justify-between gap-4 border-b border-seam pb-4">
          <p className="type-timecode flex items-baseline gap-4 text-cream-muted" aria-live="polite" aria-atomic="true">
            <span className="text-brass">{code(labels.frame, index)}</span>
            <span>
              {pad(index + 1)} / {pad(total)}
            </span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="type-label inline-flex min-h-11 items-center gap-2 border border-seam px-4 transition-colors duration-(--dur-fast) hover:border-brass hover:text-brass"
          >
            {labels.close}
            <X aria-hidden="true" className="size-4" />
          </button>
        </header>

        <div className="relative flex min-h-0 flex-1 flex-col justify-center py-4">
          <div className={sprockets} aria-hidden="true" />
          <div className="relative min-h-0 flex-1 overflow-hidden">
            <AnimatePresence initial={false} mode="popLayout" custom={shift}>
              <motion.figure
                key={frame.id}
                className="absolute inset-0 m-0 flex flex-col"
                initial={{ opacity: 0, x: shift }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -shift }}
                transition={{ duration: reduce ? duration.reduced : duration.base, ease: ease.credit }}
              >
                <div className="relative min-h-0 flex-1">
                  {frame.src ? (
                    <Image src={frame.src} alt={frame.alt} fill sizes="100vw" className="object-contain" />
                  ) : (
                    <div className="mx-auto aspect-[4/5] h-full max-w-full">
                      <FramePlaceholder alt={frame.alt} label={labels.pending} />
                    </div>
                  )}
                </div>
                <figcaption className="mx-auto mt-4 max-w-[62ch] text-center text-cream-muted">
                  <span className="type-label text-cream">{frame.title}</span>
                  <span className="mx-2 text-brass" aria-hidden="true">·</span>
                  {frame.caption}
                </figcaption>
              </motion.figure>
            </AnimatePresence>
          </div>
          <div className={`${sprockets} mt-4`} aria-hidden="true" />
        </div>

        <footer className="flex items-center justify-between gap-4 border-t border-seam pt-4">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={labels.prev}
            className="group inline-flex size-11 items-center justify-center border border-seam transition-colors duration-(--dur-fast) hover:border-brass hover:text-brass"
          >
            <ArrowLeft aria-hidden="true" className="size-4 transition-transform duration-(--dur-fast) group-hover:-translate-x-0.5 motion-reduce:transition-none" />
          </button>
          <p className="type-timecode hidden text-cream-muted md:block">{labels.hint}</p>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={labels.next}
            className="group inline-flex size-11 items-center justify-center border border-seam transition-colors duration-(--dur-fast) hover:border-brass hover:text-brass"
          >
            <ArrowRight aria-hidden="true" className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-0.5 motion-reduce:transition-none" />
          </button>
        </footer>
      </div>
    </dialog>
  );
}
