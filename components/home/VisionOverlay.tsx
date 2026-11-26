"use client";

import { animate, easeInOut, motion, useMotionValue, useReducedMotion, useTransform, type MotionValue } from "framer-motion";
import { ArrowLeft, ArrowRight, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ASPECT, BigQuote, COVER, EXIT_ZOOM, IMG, PROSCENIUM, SCREEN, WAND_TIP } from "@/components/about/CinemaVision";
import { MagicSpellCanvas, type MagicSpellHandle, type Point } from "@/components/motion/MagicSpellCanvas";
import { ease } from "@/lib/motion";

export type VisionOverlayLabels = {
  sceneLabel: string;
  sceneSlate: string;
  title: string;
  quote: string;
  quoteSource: string;
  text: string;
  exit: string;
  cta: string;
  back: string;
  wizardReadingAlt: string;
  wizardCastingAlt: string;
};

type Props = { labels: VisionOverlayLabels; contactHref: string; onClose: () => void };

/** cast adımları: 1 savurma + geri çekilme · 2 toz bulutu · 3 çarpma + atasözü büyür · 4 butonlar */
type Step = 0 | 1 | 2 | 3 | 4;
type Fx = { tip: Point; hit: Point; from: DOMRect };

const pct = (v: number) => `${v}%`;
const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Anasayfa › Vizyon sinema sahnesi (tam ekran diyalog). Hakkımda'daki scroll sahnesinin zamanla oynayan eşi:
 * 1) Bordo perde iki yana açılır, kamera salonun perdesine yumuşakça zoom yapar; ekranda büyücü, atasözü, vizyon.
 * 2) İlk "Çık"/ESC: büyücü asasını savurur, altın toz atasözünü merkeze büyütür, iletişim + geri dön çıkar.
 * 3) "Anasayfaya Dön" / ikinci ESC sahneyi kapatır; kaydırma konumu korunur, odak karta döner.
 * Reduced-motion: perde ve zoom yok, okuma karesi doğrudan; büyü adımları kesmeyle.
 */
export function VisionOverlay({ labels, contactHref, onClose }: Props) {
  const reduce = useReducedMotion() ?? false;
  const dialogRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const asaRef = useRef<HTMLDivElement>(null);
  const smallQuoteRef = useRef<HTMLQuoteElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const spellRef = useRef<MagicSpellHandle>(null);

  const [step, setStep] = useState<Step>(0);
  const stepRef = useRef<Step>(0);
  const [fx, setFx] = useState<Fx | null>(null);
  const [ready, setReady] = useState(reduce);
  const cast = step > 0;

  const go = useCallback((next: Step) => {
    stepRef.current = next;
    setStep(next);
  }, []);

  /* ---------- Kamera: perde açılır, ekrana zoom ---------- */
  const open = useMotionValue(reduce ? 1 : 0);
  const zoom = useMotionValue(reduce ? 1 : 0);
  const screen = useMotionValue(reduce ? 1 : 0);
  const zoomMax = useMotionValue(2.4);
  const exitZoom = useMotionValue(1);

  const camScale = useTransform([zoom, zoomMax] as MotionValue<number>[], ([z, s]: number[]) => 1 + (s - 1) * z);
  const camY = useTransform(zoom, (z) => pct(z * (0.5 - SCREEN.cy) * 100));
  const camX = useTransform(zoom, (z) => pct(z * (0.5 - SCREEN.cx) * 100));
  const curtainLeft = useTransform(open, [0, 1], ["0%", "-58%"]);
  const curtainRight = useTransform(open, [0, 1], ["0%", "58%"]);
  const curtainSquash = useTransform(open, [0, 1], [1, 0.34]);
  const screenEvents = useTransform(screen, (o) => (o > 0.6 ? "auto" : "none"));

  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const measure = () => {
      const { width: w, height: h } = stage.getBoundingClientRect();
      if (!w || !h) return;
      const bw = Math.max(w * COVER, h * COVER * ASPECT);
      const bh = bw / ASPECT;
      zoomMax.set(Math.max(w / (SCREEN.w * bw), h / (SCREEN.h * bh)) * 1.04);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(stage);
    return () => observer.disconnect();
  }, [zoomMax]);

  useEffect(() => {
    if (reduce) return;
    const controls = [
      animate(open, 1, { duration: 1.4, delay: 0.45, ease: ease.credit }),
      animate(zoom, 1, { duration: 1.6, delay: 1.35, ease: easeInOut }),
      animate(screen, 1, { duration: 0.6, delay: 2.75, ease: "easeOut", onComplete: () => setReady(true) }),
    ];
    return () => controls.forEach((c) => c.stop());
  }, [reduce, open, zoom, screen]);

  /* ---------- Kaydırma kilidi + odak ---------- */
  useEffect(() => {
    const html = document.documentElement;
    const gutter = window.innerWidth - html.clientWidth;
    const saved = { overflow: html.style.overflow, padding: html.style.paddingRight };
    html.style.overflow = "hidden";
    if (gutter > 0) html.style.paddingRight = `${gutter}px`;
    dialogRef.current?.focus({ preventScroll: true });
    return () => {
      html.style.overflow = saved.overflow;
      html.style.paddingRight = saved.padding;
    };
  }, []);

  /* ---------- Büyü zaman çizelgesi ---------- */
  const castSpell = useCallback(() => {
    if (stepRef.current !== 0) return;
    // Açılış henüz sürüyorsa okuma karesine kes: büyücü ve atasözü ölçülebilir olsun.
    open.set(1);
    zoom.set(1);
    screen.set(1);
    setReady(true);
    go(1);
  }, [go, open, zoom, screen]);

  useEffect(() => {
    animate(exitZoom, cast ? EXIT_ZOOM : 1, { duration: reduce ? 0 : 0.7, ease: ease.credit });
    if (!cast) return;
    const measure = () => {
      const asa = asaRef.current?.getBoundingClientRect();
      const quote = smallQuoteRef.current?.getBoundingClientRect();
      if (!asa || !quote) return;
      setFx({
        tip: { x: asa.left + asa.width * WAND_TIP.x, y: asa.top + asa.height * WAND_TIP.y },
        hit: { x: quote.left + quote.width * 0.5, y: quote.top + quote.height * 0.5 },
        from: quote,
      });
    };
    const timer = window.setTimeout(
      () => {
        measure();
        go(reduce ? 4 : 2);
      },
      reduce ? 0 : 760,
    );
    return () => clearTimeout(timer);
    // Yalnızca büyünün başlangıcında (cast false → true) bir kez kurulur.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cast]);

  useEffect(() => {
    if (reduce || !fx) return;
    let cancelled = false;
    let timer = 0;
    if (step === 2) {
      const spell = spellRef.current;
      if (spell) {
        spell.cast(fx.tip, fx.hit, { duration: 680 }).then(() => {
          if (!cancelled) go(3);
        });
      } else {
        go(3);
      }
    } else if (step === 3) {
      timer = window.setTimeout(() => go(4), 820);
    }
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [step, fx, reduce, go]);

  useEffect(() => {
    if (step === 4) backRef.current?.focus({ preventScroll: true });
  }, [step]);

  /* ---------- Klavye: ESC (1. büyü, 2. kapat) + odak tuzağı ---------- */
  const requestExit = useCallback(() => {
    if (stepRef.current === 0) castSpell();
    else onClose();
  }, [castSpell, onClose]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        event.stopPropagation();
        requestExit();
        return;
      }
      if (event.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const items = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter((el) => el.offsetParent !== null);
      if (!items.length) {
        event.preventDefault();
        return;
      }
      const first = items[0];
      const last = items[items.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && (current === first || current === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey, true);
    return () => window.removeEventListener("keydown", onKey, true);
  }, [requestExit]);

  return (
    <motion.div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label={labels.sceneLabel}
      tabIndex={-1}
      className="fixed inset-0 z-50 overflow-hidden bg-velvet outline-none"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: reduce ? 0.15 : 0.45, ease: ease.credit }}
    >
      <div ref={stageRef} className="absolute inset-0 [container-type:size]">
        {/* KAMERA: salon + perde aynı kutuda, ekran merkezli zoom */}
        {!reduce && (
          <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            <motion.div
              className="relative aspect-[1376/768] w-[max(116cqw,calc(116cqh*1.7917))] shrink-0 will-change-transform"
              style={{ x: camX, y: camY, scale: camScale, originX: SCREEN.cx, originY: SCREEN.cy }}
            >
              <Image src={IMG.salon} alt="" fill priority sizes="300vw" className="object-cover" />
              <div className="absolute overflow-hidden" style={PROSCENIUM}>
                <motion.div
                  className="absolute inset-y-0 left-0 w-1/2 origin-left bg-size-[200%_100%] bg-left"
                  style={{ x: curtainLeft, scaleX: curtainSquash, backgroundImage: `url(${IMG.perde})` }}
                >
                  <span className="absolute inset-0 bg-[linear-gradient(90deg,transparent_78%,rgb(13_10_11/0.45))]" />
                </motion.div>
                <motion.div
                  className="absolute inset-y-0 right-0 w-1/2 origin-right bg-size-[200%_100%] bg-right"
                  style={{ x: curtainRight, scaleX: curtainSquash, backgroundImage: `url(${IMG.perde})` }}
                >
                  <span className="absolute inset-0 bg-[linear-gradient(270deg,transparent_78%,rgb(13_10_11/0.45))]" />
                </motion.div>
              </div>
            </motion.div>
          </div>
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_50%_42%,transparent_52%,rgb(13_10_11/0.72))]"
        />

        {/* EKRAN İÇİ: büyücü, atasözü, vizyon metni */}
        <motion.div
          className="absolute inset-0 z-20 border border-seam bg-velvet"
          style={{ opacity: screen, scale: exitZoom, pointerEvents: screenEvents }}
        >
          <div className="frame flex h-full flex-col py-6 md:py-10 xl:py-14">
            <p className="type-timecode text-cream-muted">{labels.sceneSlate}</p>

            <div className="mt-8 flex items-start gap-4 md:mt-12 md:gap-6">
              <motion.div
                className="relative size-16 shrink-0 border border-brass/70 bg-velvet sm:size-20 md:size-28"
                animate={cast && !reduce ? { rotate: [0, -9, 5, 0], scale: [1, 1.12, 1.04, 1.06] } : { rotate: 0, scale: 1 }}
                transition={{ duration: 0.65, ease: ease.credit }}
              >
                <motion.div className="absolute inset-0" animate={{ opacity: cast ? 0 : 1 }} transition={{ duration: reduce ? 0 : 0.45 }}>
                  <Image src={IMG.reading} alt={labels.wizardReadingAlt} fill sizes="112px" className="object-cover" />
                </motion.div>
                <motion.div
                  ref={asaRef}
                  className="absolute inset-0"
                  initial={false}
                  animate={{ opacity: cast ? 1 : 0 }}
                  transition={{ duration: reduce ? 0 : 0.45, delay: cast && !reduce ? 0.12 : 0 }}
                >
                  <Image src={IMG.casting} alt={cast ? labels.wizardCastingAlt : ""} fill sizes="112px" className="object-cover" />
                </motion.div>
              </motion.div>

              <blockquote
                ref={smallQuoteRef}
                className={`max-w-[36ch] pt-0.5 font-serif text-sm leading-snug text-cream italic md:text-lg ${step >= 3 ? "invisible" : ""}`}
              >
                <p>“{labels.quote}”</p>
                <footer className="type-timecode mt-2 text-brass not-italic">— {labels.quoteSource}</footer>
              </blockquote>
            </div>

            <motion.div
              className="mt-auto"
              animate={{ opacity: cast ? 0.16 : 1 }}
              transition={{ duration: reduce ? 0 : 0.6 }}
            >
              <div className="flex items-center justify-between gap-4 border-b border-seam pb-4">
                <p className="type-timecode text-brass">{labels.title}</p>
                <button
                  type="button"
                  onClick={requestExit}
                  disabled={cast}
                  className="type-label inline-flex min-h-11 items-center gap-2 border border-seam px-4 text-cream transition-colors duration-(--dur-fast) hover:border-brass disabled:opacity-0"
                >
                  {labels.exit}
                  <X aria-hidden="true" className="size-4" />
                </button>
              </div>
              <p className="mt-5 max-w-[46ch] font-serif text-[clamp(1.0625rem,2.1vw,1.625rem)] leading-[1.55] text-cream md:mt-8">
                {labels.text}
              </p>
            </motion.div>
          </div>
        </motion.div>

        {/* Açılış sırasında da çıkılabilsin (ekran içi buton henüz görünmüyorken) */}
        {!ready && (
          <button
            type="button"
            onClick={requestExit}
            className="type-label absolute top-4 right-4 z-30 inline-flex min-h-11 items-center gap-2 border border-seam bg-velvet/90 px-4 text-cream transition-colors duration-(--dur-fast) hover:border-brass"
          >
            {labels.exit}
            <X aria-hidden="true" className="size-4" />
          </button>
        )}

        {/* BÜYÜ: toz bulutu, büyüyen atasözü, iletişim + anasayfaya dön */}
        {cast && (
          <div className="absolute inset-0 z-30">
            <motion.div
              aria-hidden="true"
              className="absolute inset-0 bg-velvet"
              initial={{ opacity: 0 }}
              animate={{ opacity: step >= 3 ? 0.7 : 0 }}
              transition={{ duration: reduce ? 0 : 0.6 }}
            />
            {!reduce && <MagicSpellCanvas ref={spellRef} className="absolute inset-0 z-10 size-full" />}
            <div className="relative flex h-full flex-col items-center justify-center gap-8 px-4 text-center md:gap-10">
              {fx && step >= 3 ? <BigQuote from={fx.from} quote={labels.quote} source={labels.quoteSource} reduce={reduce} /> : null}
              {step >= 4 && (
                <motion.div
                  className="flex flex-col items-center gap-4 sm:flex-row"
                  initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduce ? 0.2 : 0.6, ease: ease.credit }}
                >
                  <Link
                    href={contactHref}
                    className="group type-label inline-flex min-h-11 items-center gap-3 border border-brass/70 bg-bordo px-7 py-[18px] text-cream transition-colors duration-(--dur-fast) hover:bg-bordo-deep"
                  >
                    {labels.cta}
                    <ArrowRight
                      aria-hidden="true"
                      className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-1 motion-reduce:transition-none"
                    />
                  </Link>
                  <button
                    ref={backRef}
                    type="button"
                    onClick={onClose}
                    className="group type-label inline-flex min-h-11 items-center gap-3 border border-brass/60 bg-velvet px-7 py-[18px] text-cream transition-colors duration-(--dur-fast) hover:border-brass hover:bg-wine"
                  >
                    <ArrowLeft
                      aria-hidden="true"
                      className="size-4 text-brass transition-transform duration-(--dur-fast) group-hover:-translate-x-1 motion-reduce:transition-none"
                    />
                    {labels.back}
                  </button>
                </motion.div>
              )}
            </div>
          </div>
        )}

        <p aria-live="polite" className="sr-only">
          {step >= 4 ? `${labels.quote} ${labels.cta}.` : ""}
        </p>
      </div>
    </motion.div>
  );
}
