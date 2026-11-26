"use client";

import { motion, useMotionValueEvent, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { useCallback, useEffect, useRef, useState } from "react";
import { FlightStage, type FlightLabels } from "@/components/about/FlightStage";
import { ScrollCue } from "@/components/about/ScrollCue";
import { ease } from "@/lib/motion";
import { HOLD_MS, useSceneHold } from "@/lib/use-scene-hold";

type Props = {
  title: string;
  titleId: string;
  /** Başlık altındaki kısa ipucu: "KAYDIR". */
  titleHint: string;
  labels: FlightLabels;
  contactHref: string;
};

/** Uçuşun etkileşime açıldığı ilerleme: bundan önce başlık evresi. */
const FLIGHT_AT = 0.3;
/** Yukarı dönüp bu eşiğin altına inilince uçuş sıfırlanır. */
const RESET_BELOW = 0.24;
/** Okuma kapıları: başlık ekrana oturunca ve Şahgaga sahnesi tam görününce 3 sn bekleme. */
const TITLE_HOLD_AT = 0.02;
const FLIGHT_HOLD_AT = 0.42;

const stageBox = "h-[calc(100svh-var(--header-h)-var(--tabbar-h))]";

/**
 * Hakkımda › Neden Ben? sinematik sahnesi (sticky, ~300vh). Başlık ve Şahgaga sahnesi aşağı geçişte
 * birer kez 3 sn okuma beklemesi alır (useSceneHold); yukarı kaydırma ve bölüm çubuğu her zaman serbest.
 * 1. evre: ekranı kaplayan başlık "Rakiplerin yürürken sen uçmak istemez misin?" + kaydırma ipucu.
 * 2. evre: başlık zarifçe büyüyüp çekilir, Şahgaga sahnesi (FlightStage) ekranı doldurur.
 * Sahneden çıkınca (aşağı ya da yukarı) uçuş `key` ile temizce sıfırlanır.
 * Reduced-motion: başlık ve sahne sticky olmadan alt alta akar.
 */
export function WhyScene({ title, titleId, titleHint, labels, contactHref }: Props) {
  const reduce = useReducedMotion() ?? false;
  const sectionRef = useRef<HTMLElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  /** FlightStage oturumu: değişince sahne baştan (bekleme) kurulur. */
  const [take, setTake] = useState(0);
  const armed = useRef(false);

  const reset = useCallback(() => {
    if (!armed.current) return;
    armed.current = false;
    setTake((n) => n + 1);
  }, []);

  const titleHold = useSceneHold({ sectionRef, at: TITLE_HOLD_AT, duration: HOLD_MS.whyTitle });
  const flightHold = useSceneHold({ sectionRef, at: FLIGHT_HOLD_AT, duration: HOLD_MS.flight });

  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 160, damping: 32, mass: 0.6, restDelta: 0.0005 });

  const titleOpacity = useTransform(p, [0, 0.2, 0.34], [1, 1, 0]);
  const titleScale = useTransform(p, [0.18, 0.34], [1, 1.08]);
  const titleY = useTransform(p, [0.18, 0.34], ["0%", "-6%"]);
  const flightOpacity = useTransform(p, [0.24, 0.38], [0, 1]);
  const flightScale = useTransform(p, [0.24, 0.4], [1.04, 1]);
  const flightEvents = useTransform(flightOpacity, (o) => (o > 0.6 ? "auto" : "none"));

  useMotionValueEvent(p, "change", (v) => {
    if (reduce) return;
    if (v >= FLIGHT_AT) armed.current = true;
    else if (v < RESET_BELOW) reset();
  });

  /* Sahne görünümden tamamen çıkınca (aşağı kaydırıp geçince) uçuş sıfırlanır. */
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) armed.current = true;
      else reset();
    });
    observer.observe(stage);
    return () => observer.disconnect();
  }, [reset]);

  const heading = (
    <motion.h3
      id={titleId}
      className="max-w-[15ch] font-display text-[clamp(2.75rem,9.5vw,8.75rem)] leading-[0.9] font-extrabold tracking-[-0.02em] text-cream uppercase [font-stretch:87.5%]"
      initial={reduce ? false : { opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.4 }}
      transition={{ duration: 1, ease: ease.credit }}
    >
      {title}
    </motion.h3>
  );
  const rule = (
    <span aria-hidden="true" className="mt-10 flex items-center gap-3">
      <span className="h-px w-14 bg-brass/70 md:w-24" />
      <span className="size-1.5 rotate-45 bg-brass" />
      <span className="h-px w-14 bg-brass/70 md:w-24" />
    </span>
  );
  const flight = <FlightStage key={take} labels={labels} contactHref={contactHref} hold={flightHold} />;

  if (reduce) {
    return (
      <section ref={sectionRef} aria-labelledby={titleId} className="relative border-y border-seam">
        <div className="frame flex flex-col items-center py-20 text-center xl:py-28">
          {heading}
          {rule}
        </div>
        <div ref={stageRef} className="h-[min(calc(100svh-var(--header-h)-var(--tabbar-h)),46rem)] min-h-[30rem] border-t border-seam">
          {flight}
        </div>
      </section>
    );
  }

  return (
    <section ref={sectionRef} aria-labelledby={titleId} className="relative h-[300vh]">
      <div
        ref={stageRef}
        className={`sticky top-[calc(var(--header-h)+var(--tabbar-h))] ${stageBox} overflow-hidden border-y border-seam bg-velvet`}
      >
        {/* 2. evre: Şahgaga sahnesi */}
        <motion.div className="absolute inset-0" style={{ opacity: flightOpacity, scale: flightScale, pointerEvents: flightEvents }}>
          {flight}
        </motion.div>

        {/* 1. evre: ekranı kaplayan başlık */}
        <motion.div
          className="pointer-events-none absolute inset-0 z-40 bg-velvet bg-[radial-gradient(ellipse_at_50%_55%,rgb(201_164_108/0.07),transparent_62%)]"
          style={{ opacity: titleOpacity }}
        >
          <motion.div
            className="frame flex h-full flex-col items-center justify-center text-center"
            style={{ scale: titleScale, y: titleY }}
          >
            {heading}
            {rule}
          </motion.div>
          <ScrollCue text={`${titleHint} ↓`} hold={titleHold} holdMs={HOLD_MS.whyTitle} className="absolute inset-x-0 bottom-6 md:bottom-8" />
        </motion.div>
      </div>
    </section>
  );
}
