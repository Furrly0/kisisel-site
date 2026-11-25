"use client";

import {
  animate,
  easeInOut,
  motion,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ArrowDown, ArrowRight, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { ease } from "@/lib/motion";

export type CinemaLabels = {
  button: string;
  title: string;
  sceneSlate: string;
  kicker: string;
  seatHint: string;
  curtainHint: string;
  quote: string;
  quoteSource: string;
  text: string;
  exit: string;
  startNow: string;
  exitHint: string;
  sceneLabel: string;
  wizardReadingAlt: string;
  wizardCastingAlt: string;
};

type Props = {
  labels: CinemaLabels;
  contactHref: string;
  intro: React.ReactNode;
  outro: React.ReactNode;
};

/* salon.webp (1376×768) içindeki ölçülmüş bölgeler, kutu oranı cinsinden. */
const ASPECT = 1376 / 768;
const SCREEN = { cx: 0.5007, cy: 0.394, w: 0.3445, h: 0.397 };
const PROSCENIUM = { left: "26.3%", top: "7.8%", width: "47.7%", height: "60.2%" };
/** Koltuk sırtlarının başladığı çizgi (%): salon bu çizgiden ikiye bölünüp parallax ile oynatılır. */
const SEAT_LINE = 71;
/** Kamera kutusu sahneyi her yönde taşar: ayakta/oturma kaydırmasında kenar görünmez. */
const COVER = 1.16;
/** dumbledore-asa.webp içinde asanın ucundaki altın girdabın merkezi. */
const WAND_TIP = { x: 0.85, y: 0.49 };
/** Birinci çıkışta kamera koltuğa doğru geri çekilir. */
const EXIT_ZOOM = 0.82;

const IMG = {
  salon: "/images/ui/salon.webp",
  perde: "/images/ui/perde.webp",
  reading: "/images/ui/dumbledore-kitap.webp",
  casting: "/images/ui/dumbledore-asa.webp",
};

type Phase = "reading" | "cast";
/** cast adımları: 1 savurma + zoom-out · 2 huzme · 3 çarpma + alıntı büyür · 4 buton + ipucu */
type Step = 0 | 1 | 2 | 3 | 4;
type Point = { x: number; y: number };
type Fx = { tip: Point; hit: Point; from: DOMRect };

const pct = (v: number) => `${v}%`;

/**
 * Hakkımda › Vizyon: sinema koltuğuna oturma sahnesi (sticky, ~320vh).
 * 1) Ayakta başlar, scroll ile kamera alçalıp koltuğa oturur (salon + koltuk sırtı parallax).
 * 2) Bordo perde iki yana açılır, kamera ekrana zoom-in yapar.
 * 3) Ekran içi: küçük kitaplı büyücü + atasözü, altta vizyon metni.
 * 4) 1. çıkış: zoom-out, büyücü asasını savurur, altın huzme atasözünü merkeze büyütür,
 *    "Hemen başlayalım" çıkar. 2. çıkış: sahnenin sonrasına geçilir.
 * Sadece transform/opacity animasyonu. Reduced-motion: sabit son kare, adımlar kesmeyle.
 */
export function CinemaVision({ labels, contactHref, intro, outro }: Props) {
  const reduce = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const asaRef = useRef<HTMLDivElement>(null);
  const smallQuoteRef = useRef<HTMLQuoteElement>(null);
  const readRef = useRef<HTMLDivElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const afterRef = useRef<HTMLDivElement>(null);

  const [phase, setPhaseState] = useState<Phase>("reading");
  const phaseRef = useRef<Phase>("reading");
  const [step, setStep] = useState<Step>(0);
  const [fx, setFx] = useState<Fx | null>(null);
  const [onScreen, setOnScreen] = useState(false);
  const [inView, setInView] = useState(false);
  const active = reduce || onScreen;
  const cast = phase === "cast";

  const setPhase = useCallback((next: Phase) => {
    phaseRef.current = next;
    setPhaseState(next);
  }, []);

  const resetScene = useCallback(() => {
    if (phaseRef.current === "reading") return;
    setPhase("reading");
    setStep(0);
    setFx(null);
  }, [setPhase]);

  /* ---------- Scroll → kamera ---------- */
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const smooth = useSpring(scrollYProgress, { stiffness: 140, damping: 30, mass: 0.6, restDelta: 0.0005 });
  const still = useMotionValue(1);
  const p = reduce ? still : smooth;

  const zoomMax = useMotionValue(2.4);
  const exitZoom = useMotionValue(1);

  // Oturma: kamera alçalır, hafifçe dibe çöküp yerine oturur (yakın koltuk sırtları daha çok kayar).
  const roomY = useTransform(p, [0, 0.17, 0.25, 0.31], [6.5, 0.9, -0.5, 0]);
  const seatsY = useTransform(p, [0, 0.17, 0.25, 0.31], [24, 3, -1.2, 0]);
  const zoom = useTransform(p, [0.4, 0.72], [0, 1], { ease: easeInOut });
  const camScale = useTransform([zoom, zoomMax, exitZoom] as MotionValue<number>[], ([z, s, e]: number[]) => (1 + (s - 1) * z) * e);
  const camY = useTransform([roomY, zoom] as MotionValue<number>[], ([r, z]: number[]) => pct(r + z * (0.5 - SCREEN.cy) * 100));
  const camX = useTransform(zoom, (z) => pct(z * (0.5 - SCREEN.cx) * 100));
  const seatsYPct = useTransform(seatsY, pct);
  const seatsFade = useTransform(zoom, [0.5, 0.9], [1, 0]);

  // Perde: ortadan iki yana, kenarlarda toplanarak açılır.
  const curtainLeft = useTransform(p, [0.3, 0.52], ["0%", "-58%"]);
  const curtainRight = useTransform(p, [0.3, 0.52], ["0%", "58%"]);
  const curtainSquash = useTransform(p, [0.3, 0.52], [1, 0.34]);

  // Ekran içeriği ve ipuçları.
  const screenOpacity = useTransform(p, [0.68, 0.8], [0, 1]);
  const screenEvents = useTransform(screenOpacity, (o) => (o > 0.6 ? "auto" : "none"));
  const seatHintOpacity = useTransform(p, [0, 0.04, 0.22, 0.28], [1, 1, 1, 0]);
  const curtainHintOpacity = useTransform(p, [0.28, 0.33, 0.5, 0.56], [0, 1, 1, 0]);
  const slateOpacity = useTransform(p, [0.6, 0.7], [1, 0]);

  useMotionValueEvent(p, "change", (v) => {
    setOnScreen(v >= 0.74);
    if (v < 0.6) resetScene();
  });

  /* Ekran ölçüsüne göre zoom-in katsayısı: ekran sahneyi tamamen kaplasın. */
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

  /* Sahne görünürlüğü: aşağı çıkılınca sahne sıfırlanır. */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (!entry.isIntersecting) resetScene();
      },
      { rootMargin: "-160px 0px 0px 0px" },
    );
    observer.observe(stage);
    return () => observer.disconnect();
  }, [resetScene]);

  /* Birinci çıkış zaman çizelgesi. */
  useEffect(() => {
    animate(exitZoom, cast ? EXIT_ZOOM : 1, { duration: reduce ? 0 : 0.7, ease: ease.credit });
    if (!cast) return;
    const measure = () => {
      const stage = stageRef.current?.getBoundingClientRect();
      const asa = asaRef.current?.getBoundingClientRect();
      const quote = smallQuoteRef.current?.getBoundingClientRect();
      if (!stage || !asa || !quote) return;
      setFx({
        tip: { x: asa.left + asa.width * WAND_TIP.x - stage.left, y: asa.top + asa.height * WAND_TIP.y - stage.top },
        hit: { x: quote.left + quote.width * 0.5 - stage.left, y: quote.top + quote.height * 0.5 - stage.top },
        from: quote,
      });
    };
    const timers: number[] = [];
    const at = (ms: number, fn: () => void) => timers.push(window.setTimeout(fn, ms));
    if (reduce) {
      at(0, () => {
        measure();
        setStep(4);
      });
    } else {
      at(760, () => {
        measure();
        setStep(2);
      });
      at(1080, () => setStep(3));
      at(1900, () => setStep(4));
    }
    return () => timers.forEach(clearTimeout);
  }, [cast, reduce, exitZoom]);

  useEffect(() => {
    if (step === 4) ctaRef.current?.focus({ preventScroll: true });
  }, [step]);

  /* Çıkışlar */
  const leave = useCallback(() => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const stuckTop = parseFloat(getComputedStyle(stage).top) || 0;
    const top = window.scrollY + section.getBoundingClientRect().bottom - stuckTop;
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    afterRef.current?.focus({ preventScroll: true });
  }, [reduce]);

  const requestExit = useCallback(() => {
    if (phaseRef.current === "reading") {
      setPhase("cast");
      setStep(1);
    } else {
      leave();
    }
  }, [leave, setPhase]);

  useEffect(() => {
    if (!active || !inView) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      requestExit();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [active, inView, requestExit]);

  /* VİZYONUM: sahneyi baştan oynatarak ekran içine kaydırır ve okumaya odaklar. */
  const focusVision = () => {
    const section = sectionRef.current;
    const stage = stageRef.current;
    if (!section || !stage) return;
    const sectionTop = window.scrollY + section.getBoundingClientRect().top;
    const top = reduce
      ? sectionTop - (parseFloat(getComputedStyle(stage).top) || 0)
      : sectionTop + 0.86 * (section.offsetHeight - window.innerHeight);
    window.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    readRef.current?.focus({ preventScroll: true });
  };

  const hint = labels.exitHint.split(/(ESC)/);

  return (
    <>
      <div className="frame pt-20 pb-12 xl:pt-32 xl:pb-16">
        {intro}
        <button
          type="button"
          onClick={focusVision}
          className="group type-label mt-10 inline-flex min-h-11 items-center gap-3 border border-brass/60 bg-velvet px-7 py-[18px] text-cream transition-colors duration-(--dur-fast) hover:border-brass hover:bg-wine"
        >
          {labels.button}
          <ArrowDown
            aria-hidden="true"
            className="size-4 text-brass transition-transform duration-(--dur-fast) group-hover:translate-y-1 motion-reduce:transition-none"
          />
        </button>
      </div>

      <section ref={sectionRef} aria-label={labels.sceneLabel} className={reduce ? "relative" : "relative h-[320vh]"}>
        <div
          ref={stageRef}
          className={`${
            reduce
              ? "relative h-[min(calc(100svh-var(--header-h)-var(--tabbar-h)),52rem)]"
              : "sticky top-[calc(var(--header-h)+var(--tabbar-h))] h-[calc(100svh-var(--header-h)-var(--tabbar-h))]"
          } overflow-hidden border-y border-seam bg-velvet [container-type:size]`}
        >
          {/* KAMERA: salon, koltuk sırtları ve perde aynı kutuda; ekran merkezli zoom. */}
          <div aria-hidden="true" className="absolute inset-0 flex items-center justify-center">
            <motion.div
              className="relative aspect-[1376/768] w-[max(116cqw,calc(116cqh*1.7917))] shrink-0 will-change-transform"
              style={{ x: camX, y: camY, scale: camScale, originX: SCREEN.cx, originY: SCREEN.cy }}
            >
              <div className="absolute inset-0 [clip-path:inset(0_0_29%_0)]">
                <Image src={IMG.salon} alt="" fill sizes="300vw" className="object-cover" />
              </div>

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

              <motion.div
                className="absolute inset-0"
                style={{ y: seatsYPct, opacity: seatsFade, clipPath: `inset(${SEAT_LINE}% 0 0 0)` }}
              >
                <Image src={IMG.salon} alt="" fill sizes="300vw" className="object-cover" />
              </motion.div>
            </motion.div>
          </div>

          {/* Sinematik kenar kararması */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-10 bg-[radial-gradient(ellipse_at_50%_42%,transparent_52%,rgb(13_10_11/0.72))]"
          />

          {!reduce && (
            <div aria-hidden="true" className="frame pointer-events-none absolute inset-x-0 inset-y-0 z-10 flex flex-col justify-between py-5 md:py-8">
              <motion.p style={{ opacity: slateOpacity }} className="type-timecode text-cream-muted">
                {labels.sceneSlate} · <span className="text-brass">{labels.kicker}</span>
              </motion.p>
              <div className="relative h-4">
                <motion.p style={{ opacity: seatHintOpacity }} className="type-timecode absolute inset-x-0 bottom-0 flex items-center gap-2 text-cream">
                  <ArrowDown className="size-3.5 text-brass" /> {labels.seatHint}
                </motion.p>
                <motion.p style={{ opacity: curtainHintOpacity }} className="type-timecode absolute inset-x-0 bottom-0 text-cream-muted">
                  {labels.curtainHint}
                </motion.p>
              </div>
            </div>
          )}

          {/* EKRAN İÇİ: sakin okuma. Birinci çıkışta ekranla birlikte geri çekilir. */}
          <motion.div
            className="absolute inset-0 z-20 border border-seam bg-velvet"
            style={{ opacity: screenOpacity, scale: exitZoom, pointerEvents: screenEvents }}
          >
            <div className="frame flex h-full flex-col py-6 md:py-10 xl:py-14">
              <div className="flex items-start gap-3 sm:gap-4 md:gap-5">
                <motion.div
                  className="relative size-14 shrink-0 border border-brass/70 bg-velvet sm:size-16 md:size-20"
                  animate={cast && !reduce ? { rotate: [0, -9, 5, 0], scale: [1, 1.12, 1.04, 1.06] } : { rotate: 0, scale: 1 }}
                  transition={{ duration: 0.65, ease: ease.credit }}
                >
                  <motion.div className="absolute inset-0" animate={{ opacity: cast ? 0 : 1 }} transition={{ duration: reduce ? 0 : 0.45 }}>
                    <Image src={IMG.reading} alt={labels.wizardReadingAlt} fill sizes="80px" className="object-cover" />
                  </motion.div>
                  <motion.div
                    ref={asaRef}
                    className="absolute inset-0"
                    initial={false}
                    animate={{ opacity: cast ? 1 : 0 }}
                    transition={{ duration: reduce ? 0 : 0.45, delay: cast && !reduce ? 0.12 : 0 }}
                  >
                    <Image src={IMG.casting} alt={cast ? labels.wizardCastingAlt : ""} fill sizes="80px" className="object-cover" />
                  </motion.div>
                </motion.div>

                <blockquote
                  ref={smallQuoteRef}
                  className={`max-w-[34ch] pt-0.5 font-serif text-xs leading-snug text-cream italic sm:text-sm md:text-base ${
                    step >= 3 ? "invisible" : ""
                  }`}
                >
                  <p>“{labels.quote}”</p>
                  <footer className="type-timecode mt-2 text-brass not-italic">— {labels.quoteSource}</footer>
                </blockquote>
              </div>

              <motion.div
                ref={readRef}
                tabIndex={-1}
                className="mt-auto -outline-offset-4"
                animate={{ opacity: cast ? 0.16 : 1 }}
                transition={{ duration: reduce ? 0 : 0.6 }}
              >
                <div className="flex items-center justify-between gap-4 border-b border-seam pb-4">
                  <p className="type-timecode text-brass">{labels.title}</p>
                  <button
                    type="button"
                    onClick={requestExit}
                    className="type-label inline-flex min-h-11 items-center gap-2 border border-seam px-4 text-cream transition-colors duration-(--dur-fast) hover:border-brass"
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

          {/* BÜYÜ: huzme, parçacıklar, büyüyen atasözü ve "Hemen başlayalım". Her tık = ikinci çıkış. */}
          {cast && (
            <div className="absolute inset-0 z-30 cursor-pointer" onClick={leave}>
              <motion.div
                aria-hidden="true"
                className="absolute inset-0 bg-velvet"
                initial={{ opacity: 0 }}
                animate={{ opacity: step >= 3 ? 0.7 : 0 }}
                transition={{ duration: reduce ? 0 : 0.6 }}
              />
              {!reduce && fx && step >= 2 && <Beam tip={fx.tip} hit={fx.hit} fading={step >= 3} />}
              {!reduce && fx && step >= 3 && <Burst at={fx.hit} />}
              <div className="relative flex h-full flex-col items-center justify-center gap-8 px-4 text-center md:gap-10">
                {fx && step >= 3 ? <BigQuote from={fx.from} quote={labels.quote} source={labels.quoteSource} reduce={reduce} /> : null}
                {step >= 4 && (
                  <motion.div
                    className="flex flex-col items-center gap-5"
                    initial={reduce ? { opacity: 0 } : { opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduce ? 0.2 : 0.6, ease: ease.credit }}
                  >
                    <Link
                      ref={ctaRef}
                      href={contactHref}
                      onClick={(event) => event.stopPropagation()}
                      className="group type-label inline-flex min-h-11 items-center gap-3 border border-brass/70 bg-bordo px-7 py-[18px] text-cream transition-colors duration-(--dur-fast) hover:bg-bordo-deep"
                    >
                      {labels.startNow}
                      <ArrowRight
                        aria-hidden="true"
                        className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-1 motion-reduce:transition-none"
                      />
                    </Link>
                    <p className="type-timecode text-cream-muted">
                      {hint.map((part, index) =>
                        part === "ESC" ? (
                          <kbd key={index} className="border border-seam px-1.5 py-0.5 font-mono text-cream">
                            ESC
                          </kbd>
                        ) : (
                          part
                        ),
                      )}
                    </p>
                  </motion.div>
                )}
              </div>
            </div>
          )}

          <p aria-live="polite" className="sr-only">
            {cast && step >= 4 ? `${labels.quote} ${labels.startNow}. ${labels.exitHint}` : ""}
          </p>
        </div>
      </section>

      <div ref={afterRef} tabIndex={-1} className="frame py-16 -outline-offset-4 xl:py-24">
        {outro}
      </div>
    </>
  );
}

/** Asanın ucundan atasözüne kavisli altın huzme (stroke draw-on, pathLength). */
function Beam({ tip, hit, fading }: { tip: Point; hit: Point; fading: boolean }) {
  const id = useId();
  const cx = (tip.x + hit.x) / 2;
  const cy = Math.min(tip.y, hit.y) - Math.max(36, Math.abs(hit.x - tip.x) * 0.35);
  const d = `M ${tip.x} ${tip.y} Q ${cx} ${cy} ${hit.x} ${hit.y}`;
  const draw = { initial: { pathLength: 0 }, animate: { pathLength: 1 }, transition: { duration: 0.32, ease: ease.cut } };

  return (
    <motion.svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full overflow-visible"
      animate={{ opacity: fading ? 0 : 1 }}
      transition={{ duration: 0.45, delay: fading ? 0.25 : 0 }}
    >
      <defs>
        <linearGradient id={id} gradientUnits="userSpaceOnUse" x1={tip.x} y1={tip.y} x2={hit.x} y2={hit.y}>
          <stop offset="0" stopColor="#C9A46C" />
          <stop offset="1" stopColor="#F5D08A" />
        </linearGradient>
      </defs>
      <motion.path d={d} fill="none" stroke="#F5D08A" strokeOpacity={0.18} strokeWidth={10} strokeLinecap="round" {...draw} />
      <motion.path d={d} fill="none" stroke={`url(#${id})`} strokeWidth={2.5} strokeLinecap="round" {...draw} />
      <motion.circle
        cx={tip.x}
        cy={tip.y}
        r={10}
        fill="none"
        stroke="#F5D08A"
        strokeWidth={1.5}
        initial={{ scale: 0.4, opacity: 1 }}
        animate={{ scale: 2.4, opacity: 0 }}
        transition={{ duration: 0.6, ease: ease.credit }}
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
      />
    </motion.svg>
  );
}

/* Deterministik parçacık dağılımı (SSR/CSR aynı, Math.random yok). */
const SPARKS = Array.from({ length: 30 }, (_, i) => {
  const r = (n: number) => {
    const x = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return x - Math.floor(x);
  };
  const angle = (i / 30) * Math.PI * 2 + r(1) * 0.5;
  const dist = 44 + r(2) * 120;
  return {
    x: Math.cos(angle) * dist,
    y: Math.sin(angle) * dist * 0.75 + 18 * r(3),
    size: 2 + Math.round(r(4) * 3),
    color: i % 3 === 0 ? "#F3ECE6" : i % 3 === 1 ? "#F5D08A" : "#C9A46C",
    duration: 0.7 + r(5) * 0.5,
  };
});

/** Çarpma noktasında 60fps parçacık patlaması: yalnızca transform + opacity. */
function Burst({ at }: { at: Point }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute z-10" style={{ left: at.x, top: at.y }}>
      <motion.span
        className="absolute -top-8 -left-8 size-16 rounded-full border border-brass-light"
        initial={{ scale: 0.2, opacity: 1 }}
        animate={{ scale: 3, opacity: 0 }}
        transition={{ duration: 0.7, ease: ease.credit }}
      />
      {SPARKS.map((spark, index) => (
        <motion.span
          key={index}
          className="absolute rounded-full will-change-transform"
          style={{ width: spark.size, height: spark.size, background: spark.color, left: -spark.size / 2, top: -spark.size / 2 }}
          initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
          animate={{ x: spark.x, y: spark.y, opacity: 0, scale: 0.3 }}
          transition={{ duration: spark.duration, ease: ease.credit }}
        />
      ))}
    </div>
  );
}

/** Küçük atasözü kendi yerinden (FLIP) merkeze uçup büyür; çarpmada pirinç-altından kremaya döner. */
function BigQuote({ from, quote, source, reduce }: { from: DOMRect; quote: string; source: string; reduce: boolean }) {
  const ref = useRef<HTMLQuoteElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || reduce) return;
    const to = el.getBoundingClientRect();
    const dx = from.left + from.width / 2 - (to.left + to.width / 2);
    const dy = from.top + from.height / 2 - (to.top + to.height / 2);
    const s = Math.max(0.12, from.width / to.width);
    el.style.transform = `translate(${dx}px, ${dy}px) scale(${s})`;
    const controls = animate(el, { x: [dx, 0], y: [dy, 0], scale: [s, 1] }, { duration: 0.9, ease: ease.credit });
    return () => controls.stop();
  }, [from, reduce]);

  return (
    <motion.blockquote
      ref={ref}
      className="max-w-[22ch] font-serif text-[clamp(1.5rem,4.6vw,3.5rem)] leading-[1.15] italic will-change-transform"
      initial={reduce ? { opacity: 0, color: "#F3ECE6" } : { color: "#F5D08A" }}
      animate={{ opacity: 1, color: "#F3ECE6" }}
      transition={{ duration: reduce ? 0.2 : 1.2, ease: ease.credit }}
    >
      <p>“{quote}”</p>
      <footer className="type-timecode mt-5 text-brass not-italic">— {source}</footer>
    </motion.blockquote>
  );
}
