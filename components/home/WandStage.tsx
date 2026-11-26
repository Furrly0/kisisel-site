"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, RotateCcw, WandSparkles, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { createContext, useContext, useEffect, useRef, useState } from "react";
import { MagicSpellCanvas, type MagicSpellHandle, type Point } from "@/components/motion/MagicSpellCanvas";
import { WandCanvas, type Charge, type WandCanvasHandle } from "@/components/motion/WandCanvas";
import { ease } from "@/lib/motion";

export type WandLabels = {
  standKicker: string;
  take: string;
  drop: string;
  dropEsc: string;
  standHint: string;
  inHand: string;
  hold: string;
  charging: string;
  ready: string;
  taken: string;
  dropped: string;
  holeLabel: string;
  holeAlt: string;
  holeKicker: string;
  start: string;
  restore: string;
  absorbed: string;
  restored: string;
};

type WandApi = {
  active: boolean;
  take: (at?: Point) => void;
  drop: () => void;
  /** Asa ucundan elemanın merkezine altın toz bulutu fırlatır; çarpmada çözülür. */
  castAt: (element: HTMLElement) => Promise<void>;
  labels: WandLabels;
};

const WandContext = createContext<WandApi | null>(null);

export function useWand() {
  const api = useContext(WandContext);
  if (!api) throw new Error("useWand yalnızca <WandStage> içinde kullanılabilir.");
  return api;
}

/** Zamanlama (ms): kısa tık, şarjın başladığı an, bırakılabilir eşik, halkanın dolduğu an. */
const SHORT = 350;
const CHARGE = 400;
const READY = 900;
const FULL = 1100;
/** Asa SVG'sinde ucun (sıcak nokta) konumu. */
const HOT = 6;

type Hole = null | "opening" | "open" | "restoring";
type Press = { start: number; origin: () => Point; pointerId: number; charging: boolean; ready: boolean; raf: number };
type Absorbed = { el: HTMLElement; frames: Keyframe[]; anim: Animation; position: string; zIndex: string };

const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));

/** Elemanın merkezinden ekran merkezine dönerek, küçülerek inen spiral yol (WAAPI keyframe'leri). */
function spiral(rect: DOMRect, center: Point, dir: number): Keyframe[] {
  const ex = rect.left + rect.width / 2;
  const ey = rect.top + rect.height / 2;
  const r0 = Math.hypot(ex - center.x, ey - center.y);
  const a0 = Math.atan2(ey - center.y, ex - center.x);
  const frames: Keyframe[] = [];
  for (let i = 0; i <= 12; i++) {
    const t = i / 12;
    const a = a0 + dir * t * Math.PI * 1.6;
    const r = r0 * Math.pow(1 - t, 1.25);
    const x = center.x + Math.cos(a) * r - ex;
    const y = center.y + Math.sin(a) * r - ey;
    const scale = Math.max(0.005, Math.pow(1 - t, 1.15));
    frames.push({
      offset: t,
      transform: `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) rotate(${(dir * 540 * t * t).toFixed(1)}deg) scale(${scale.toFixed(3)})`,
      opacity: t < 0.72 ? 1 : Math.max(0, 1 - (t - 0.72) / 0.28),
    });
  }
  return frames;
}

type Props = { children: React.ReactNode; labels: WandLabels; contactHref: string };

/**
 * Anasayfa › Asa sahnesi. "Asayı Al" ile imleç oymalı asaya dönüşür; ucundan 60fps altın iz dökülür.
 * Kısa tık (<350ms) proje kartında büyü; basılı tutma (≥400ms) güç toplar, ≥900ms bırakılınca şok dalgası
 * + dönen karadelik açılır ve sayfadaki tüm bölümler spiral çizerek içine çekilir. "Hadi başlayalım" iletişime,
 * "Her şeyi geri çevir" her şeyi eski yerine fırlatır. Hareket tamamen transform/opacity (WAAPI + Canvas).
 */
export function WandStage({ children, labels, contactHref }: Props) {
  const reduce = useReducedMotion() ?? false;
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  const [active, setActive] = useState(false);
  const [hole, setHole] = useState<Hole>(null);
  const [power, setPower] = useState<"idle" | "charging" | "ready">("idle");
  const [announce, setAnnounce] = useState("");

  const rootRef = useRef<HTMLDivElement>(null);
  const wandRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const holdRef = useRef<HTMLButtonElement>(null);
  const ctaRef = useRef<HTMLAnchorElement>(null);
  const canvasRef = useRef<WandCanvasHandle>(null);
  const spellRef = useRef<MagicSpellHandle>(null);

  const holeRef = useRef<Hole>(null);
  const tip = useRef({ x: -100, y: -100, seen: false });
  const press = useRef<Press | null>(null);
  const suppressUntil = useRef(0);
  const absorbed = useRef<Absorbed[]>([]);
  const scrollLock = useRef<{ overflow: string; padding: string } | null>(null);

  const setHoleState = (next: Hole) => {
    holeRef.current = next;
    setHole(next);
  };

  /* ---------- Asa imleci ---------- */
  const placeWand = (jitter = 0) => {
    const wand = wandRef.current;
    if (!wand) return;
    const { x, y, seen } = tip.current;
    const jx = jitter ? (Math.random() - 0.5) * jitter * 2 : 0;
    const jy = jitter ? (Math.random() - 0.5) * jitter * 2 : 0;
    wand.style.transform = `translate3d(${x - HOT + jx}px, ${y - HOT + jy}px, 0)`;
    wand.style.opacity = seen ? "1" : "0";
  };

  const swing = () => {
    if (reduceRef.current) return;
    swingRef.current?.animate(
      [{ rotate: "0deg" }, { rotate: "-16deg", offset: 0.3 }, { rotate: "7deg", offset: 0.7 }, { rotate: "0deg" }],
      { duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
    );
  };

  /* ---------- Kaydırma kilidi ---------- */
  const lockScroll = () => {
    if (scrollLock.current) return;
    const html = document.documentElement;
    const gutter = window.innerWidth - html.clientWidth;
    scrollLock.current = { overflow: html.style.overflow, padding: html.style.paddingRight };
    html.style.overflow = "hidden";
    if (gutter > 0) html.style.paddingRight = `${gutter}px`;
  };
  const unlockScroll = () => {
    const saved = scrollLock.current;
    if (!saved) return;
    document.documentElement.style.overflow = saved.overflow;
    document.documentElement.style.paddingRight = saved.padding;
    scrollLock.current = null;
  };

  /* ---------- Karadelik ---------- */
  const resetAbsorbed = () => {
    for (const item of absorbed.current) {
      item.anim.cancel();
      item.el.style.position = item.position;
      item.el.style.zIndex = item.zIndex;
    }
    absorbed.current = [];
  };

  const absorb = async () => {
    const root = rootRef.current;
    if (!root) return;
    const r = reduceRef.current;
    const center = { x: window.innerWidth / 2, y: window.innerHeight / 2 };
    const targets = [document.querySelector("body > header"), ...Array.from(root.children), document.querySelector("body > footer")]
      .filter((el): el is HTMLElement => el instanceof HTMLElement && el.tagName !== "SCRIPT" && el.offsetHeight > 0)
      .map((el) => ({ el, rect: el.getBoundingClientRect() }))
      .sort((a, b) => {
        const d = (rect: DOMRect) => Math.hypot(rect.left + rect.width / 2 - center.x, rect.top + rect.height / 2 - center.y);
        return d(a.rect) - d(b.rect);
      });

    absorbed.current = targets.map(({ el, rect }, index) => {
      const frames: Keyframe[] = r ? [{ opacity: 1 }, { opacity: 0 }] : spiral(rect, center, 1);
      const position = el.style.position;
      const zIndex = el.style.zIndex;
      // Bölümler karadeliğin önünden geçip merkezinde kaybolsun
      if (getComputedStyle(el).position === "static") el.style.position = "relative";
      el.style.zIndex = "61";
      const anim = el.animate(frames, {
        duration: r ? 300 : 1500,
        delay: r ? 0 : index * 120,
        easing: r ? "linear" : "cubic-bezier(0.5, 0, 0.75, 0.4)",
        fill: "both",
      });
      return { el, frames, anim, position, zIndex };
    });
    await Promise.all(absorbed.current.map((item) => item.anim.finished.catch(() => undefined)));
  };

  const unleash = async (origin: Point) => {
    if (holeRef.current) return;
    setHoleState("opening");
    canvasRef.current?.shockwave(origin.x, origin.y, 1.1);
    lockScroll();
    await wait(reduceRef.current ? 0 : 420);
    await absorb();
    if (holeRef.current !== "opening") return;
    setHoleState("open");
    setAnnounce(labels.absorbed);
  };

  const restore = async () => {
    if (holeRef.current !== "open") return;
    const r = reduceRef.current;
    setHoleState("restoring");
    canvasRef.current?.shockwave(window.innerWidth / 2, window.innerHeight / 2, 1.5);
    const list = absorbed.current;
    const back = list.map((item, index) => {
      const frames = [...item.frames].reverse().map((frame) => ({ ...frame, offset: 1 - (frame.offset as number) }));
      const anim = item.el.animate(r ? [{ opacity: 0 }, { opacity: 1 }] : frames, {
        duration: r ? 300 : 1300,
        delay: r ? 0 : (list.length - 1 - index) * 90,
        easing: r ? "linear" : "cubic-bezier(0.16, 1, 0.3, 1)",
        fill: "both",
      });
      item.anim.cancel();
      item.anim = anim;
      return anim;
    });
    await Promise.all(back.map((anim) => anim.finished.catch(() => undefined)));
    resetAbsorbed();
    unlockScroll();
    setHoleState(null);
    setAnnounce(labels.restored);
  };

  /* ---------- Basılı tutma → güç toplama ---------- */
  const chargeSource = (): Charge | null => {
    const p = press.current;
    if (!p || !p.charging) return null;
    const held = performance.now() - p.start;
    const at = p.origin();
    return { x: at.x, y: at.y, progress: Math.min(1, held / FULL), ready: held >= READY };
  };

  const beginPress = (origin: () => Point, pointerId: number) => {
    if (press.current || holeRef.current) return;
    const p: Press = { start: performance.now(), origin, pointerId, charging: false, ready: false, raf: 0 };
    press.current = p;
    const loop = () => {
      if (press.current !== p) return;
      const held = performance.now() - p.start;
      if (held >= CHARGE && !p.charging) {
        p.charging = true;
        setPower("charging");
        canvasRef.current?.setChargeSource(chargeSource);
      }
      if (held >= READY && !p.ready) {
        p.ready = true;
        setPower("ready");
      }
      // Gerilim titreşimi: güç arttıkça asa hafifçe titrer
      if (p.charging && !reduceRef.current) placeWand(1 + 2.2 * Math.min(1, held / FULL));
      p.raf = requestAnimationFrame(loop);
    };
    p.raf = requestAnimationFrame(loop);
  };

  const endPress = (cancelled = false) => {
    const p = press.current;
    if (!p) return;
    press.current = null;
    cancelAnimationFrame(p.raf);
    const now = performance.now();
    const held = now - p.start;
    const at = p.origin();
    setPower("idle");
    placeWand();
    // Uzun basıştan sonra gelen tıklama bağlantı/kart açmasın
    if (held >= SHORT) suppressUntil.current = now + 400;
    if (!p.charging) return;
    if (!cancelled && held >= READY) {
      swing();
      void unleash(at);
    } else {
      canvasRef.current?.fizzle(at.x, at.y);
    }
  };

  /* ---------- Al / bırak ---------- */
  const take = (at?: Point) => {
    if (at) tip.current = { x: at.x, y: at.y, seen: true };
    setActive(true);
    setAnnounce(labels.taken);
  };

  const drop = () => {
    if (holeRef.current) return;
    endPress(true);
    setActive(false);
    setAnnounce(labels.dropped);
  };

  const castAt = async (element: HTMLElement) => {
    const box = element.getBoundingClientRect();
    const to = { x: box.left + box.width / 2, y: box.top + box.height / 2 };
    const from = tip.current.seen ? { x: tip.current.x, y: tip.current.y } : { x: to.x, y: box.bottom + 80 };
    swing();
    await spellRef.current?.cast(from, to);
  };

  /** Pencere dinleyicileri her render'da en güncel fonksiyonları çağırsın diye. */
  const latest = useRef({ beginPress, endPress, drop, restore, placeWand });
  latest.current = { beginPress, endPress, drop, restore, placeWand };

  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    html.classList.add("wand-on");
    latest.current.placeWand();

    const move = (event: PointerEvent) => {
      const t = tip.current;
      const speed = t.seen ? Math.hypot(event.clientX - t.x, event.clientY - t.y) : 0;
      tip.current = { x: event.clientX, y: event.clientY, seen: true };
      if (!press.current?.charging) latest.current.placeWand();
      if (event.pointerType !== "touch" && speed > 1.5) canvasRef.current?.trail(event.clientX, event.clientY, speed);
    };
    const down = (event: PointerEvent) => {
      tip.current = { x: event.clientX, y: event.clientY, seen: true };
      latest.current.placeWand();
      // Dokunmatikte kaydırma çakışmasın: güç toplama köşedeki düğmeyle
      if (event.button !== 0 || event.pointerType === "touch" || holeRef.current) return;
      if (event.target instanceof Element && event.target.closest("[data-wand-control]")) return;
      latest.current.beginPress(() => ({ x: tip.current.x, y: tip.current.y }), event.pointerId);
    };
    const up = (event: PointerEvent) => {
      if (press.current?.pointerId === event.pointerId) latest.current.endPress();
    };
    const cancel = (event: PointerEvent) => {
      if (press.current?.pointerId === event.pointerId) latest.current.endPress(true);
    };
    const click = (event: MouseEvent) => {
      if (performance.now() < suppressUntil.current) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    const menu = (event: Event) => {
      if (press.current) event.preventDefault();
    };
    const key = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (holeRef.current === "open") void latest.current.restore();
      else if (!holeRef.current) latest.current.drop();
    };
    const leave = (event: PointerEvent) => {
      if (event.relatedTarget === null && wandRef.current) wandRef.current.style.opacity = "0";
    };

    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down, true);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", cancel);
    window.addEventListener("click", click, true);
    window.addEventListener("contextmenu", menu);
    window.addEventListener("keydown", key);
    document.addEventListener("pointerout", leave);
    return () => {
      html.classList.remove("wand-on");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down, true);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", cancel);
      window.removeEventListener("click", click, true);
      window.removeEventListener("contextmenu", menu);
      window.removeEventListener("keydown", key);
      document.removeEventListener("pointerout", leave);
    };
  }, [active]);

  // Sayfadan çıkarken (ör. "Hadi başlayalım") kalıcı katmanlar (header/footer) eski hâline dönsün.
  useEffect(
    () => () => {
      if (press.current) cancelAnimationFrame(press.current.raf);
      resetAbsorbed();
      unlockScroll();
    },
    [],
  );

  useEffect(() => {
    if (hole === "open") ctaRef.current?.focus({ preventScroll: true });
  }, [hole]);

  /* ---------- Köşedeki "Basılı tut" düğmesi (dokunmatik + klavye) ---------- */
  const holdOrigin = (pointerType: string) => () => {
    if (pointerType !== "touch" && pointerType !== "key") return { x: tip.current.x, y: tip.current.y };
    const box = holdRef.current?.getBoundingClientRect();
    return box ? { x: box.left + box.width / 2, y: box.top - 72 } : { x: window.innerWidth / 2, y: window.innerHeight / 2 };
  };

  const api: WandApi = { active, take, drop, castAt, labels };
  const holdLabel = power === "ready" ? labels.ready : power === "charging" ? labels.charging : labels.hold;

  return (
    <WandContext.Provider value={api}>
      <div ref={rootRef}>{children}</div>

      <MagicSpellCanvas ref={spellRef} className="fixed inset-0 z-[76] size-full" />
      <WandCanvas ref={canvasRef} reduce={reduce} className="fixed inset-0 z-[77] size-full" />

      {active && (
        <>
          {/* Asa imleci */}
          <div
            ref={wandRef}
            aria-hidden="true"
            className="pointer-events-none fixed top-0 left-0 z-[80] opacity-0 will-change-transform"
          >
            <div ref={swingRef} style={{ transformOrigin: `${HOT}px ${HOT}px` }}>
              <WandArt />
            </div>
          </div>

          {!hole && (
            <div className="fixed top-[calc(var(--header-h)+0.75rem)] right-4 z-[78] flex items-center gap-3 border border-brass/50 bg-velvet/95 py-1 pr-1 pl-3">
              <span className="type-timecode hidden text-brass sm:inline">{labels.inHand}</span>
              <button
                type="button"
                data-wand-control
                onClick={drop}
                className="type-label inline-flex min-h-11 items-center gap-2 border border-seam px-3 text-cream transition-colors duration-(--dur-fast) hover:border-brass"
              >
                <X aria-hidden="true" className="size-4 text-brass" />
                {labels.dropEsc}
              </button>
            </div>
          )}

          {!hole && (
            <button
              ref={holdRef}
              type="button"
              data-wand-control
              aria-label={labels.hold}
              onPointerDown={(event) => {
                if (event.button !== 0) return;
                event.preventDefault();
                event.currentTarget.setPointerCapture(event.pointerId);
                tip.current = { x: event.clientX, y: event.clientY, seen: true };
                beginPress(holdOrigin(event.pointerType), event.pointerId);
              }}
              onKeyDown={(event) => {
                if ((event.key === " " || event.key === "Enter") && !event.repeat) {
                  event.preventDefault();
                  beginPress(holdOrigin("key"), -1);
                }
              }}
              onKeyUp={(event) => {
                if (event.key === " " || event.key === "Enter") endPress();
              }}
              onBlur={() => endPress(true)}
              className={`type-label fixed bottom-4 left-4 z-[78] inline-flex min-h-14 touch-none items-center gap-3 border px-4 text-cream transition-colors duration-(--dur-fast) select-none ${
                power === "idle" ? "border-brass/60 bg-velvet/95" : power === "charging" ? "border-brass bg-wine" : "border-brass-light bg-bordo"
              }`}
            >
              <WandSparkles aria-hidden="true" className="size-4 text-brass-light" />
              <span aria-live="polite">{holdLabel}</span>
            </button>
          )}
        </>
      )}

      {/* KARADELİK */}
      {hole && (
        <div
          role={hole === "open" ? "dialog" : undefined}
          aria-modal={hole === "open" ? true : undefined}
          aria-label={labels.holeLabel}
          className="fixed inset-0 z-[55] grid place-items-center overflow-hidden"
        >
          <motion.div
            aria-hidden="true"
            className="absolute inset-0 bg-velvet"
            initial={{ opacity: 0 }}
            animate={{ opacity: hole === "restoring" ? 0 : 1 }}
            transition={{ duration: reduce ? 0.2 : hole === "restoring" ? 1.2 : 0.9, ease: ease.credit }}
          />
          <motion.div
            className="absolute aspect-square w-[min(96vmin,860px)] mix-blend-screen [mask-image:radial-gradient(circle_at_50%_50%,#000_46%,transparent_70%)]"
            initial={reduce ? { opacity: 0 } : { scale: 0, rotate: -160, opacity: 0 }}
            animate={
              hole === "restoring"
                ? reduce
                  ? { opacity: 0 }
                  : { scale: 1.5, rotate: 50, opacity: 0 }
                : { scale: 1, rotate: 0, opacity: hole === "open" ? 0.72 : 1 }
            }
            transition={{ duration: reduce ? 0.2 : hole === "restoring" ? 1 : 1.3, ease: ease.credit }}
          >
            <Image
              src="/images/ui/karadelik.webp"
              alt={labels.holeAlt}
              width={1024}
              height={1024}
              draggable={false}
              className="hole-spin size-full select-none"
            />
          </motion.div>

          <AnimatePresence>
            {hole === "open" && (
              <motion.div
                className="relative z-10 flex flex-col items-center px-4 text-center"
                initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.9, filter: "blur(6px)" }}
                animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, filter: "blur(0px)" }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 1.08 }}
                transition={{ duration: reduce ? 0.2 : 0.8, ease: ease.credit }}
              >
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-1/2 -z-10 size-[min(92vmin,640px)] -translate-1/2 rounded-full bg-[radial-gradient(circle,rgb(13_10_11/0.9)_0%,rgb(13_10_11/0.6)_42%,transparent_70%)]"
                />
                <p className="type-timecode text-brass">{labels.holeKicker}</p>
                <Link
                  ref={ctaRef}
                  href={contactHref}
                  data-wand-control
                  className="group mt-6 inline-flex items-center gap-[0.3em] font-display text-[clamp(2.5rem,9vw,6.5rem)] leading-[0.92] font-bold tracking-[-0.015em] text-cream"
                >
                  <span className="border-b-2 border-bordo pb-[0.08em] transition-colors duration-(--dur-fast) group-hover:border-brass">
                    {labels.start}
                  </span>
                  <ArrowRight
                    aria-hidden="true"
                    className="size-[0.55em] text-brass transition-transform duration-(--dur-fast) group-hover:translate-x-2 motion-reduce:transition-none"
                  />
                </Link>
                <button
                  type="button"
                  data-wand-control
                  onClick={() => void restore()}
                  className="type-label mt-10 inline-flex min-h-11 items-center gap-2 border border-brass/50 bg-velvet/80 px-5 text-cream transition-colors duration-(--dur-fast) hover:border-brass"
                >
                  <RotateCcw aria-hidden="true" className="size-4 text-brass" />
                  {labels.restore}
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </WandContext.Provider>
  );
}

/* ---------------------------------------------------------------- */

/** Anasayfa SAHNE 03 › pirinç/bordo asa standı: "Asayı Al" / "Asayı Bırak". */
export function WandStand({ className = "" }: { className?: string }) {
  const { active, take, drop, labels } = useWand();

  return (
    <div className={`relative border border-seam bg-velvet ${className}`}>
      <span aria-hidden="true" className="absolute inset-x-0 top-0 h-px bg-brass/70" />
      <div className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:gap-6 md:p-5">
        {/* Stand: iki pirinç çatal; asa elde değilken üstünde yatar */}
        <svg viewBox="0 0 160 44" aria-hidden="true" className="h-11 w-40 shrink-0">
          <WandDefs />
          <line x1="8" y1="40" x2="152" y2="40" stroke="#2D2024" strokeWidth="2" />
          <path d="M34 40 V22 M28 16 L34 22 L40 16" stroke="#C9A46C" strokeWidth="1.5" fill="none" />
          <path d="M126 40 V22 M120 16 L126 22 L132 16" stroke="#C9A46C" strokeWidth="1.5" fill="none" />
          <circle cx="34" cy="40" r="2.5" fill="#B8293D" />
          <circle cx="126" cy="40" r="2.5" fill="#B8293D" />
          {active ? (
            <line x1="14" y1="18" x2="148" y2="18" stroke="#A6969A" strokeWidth="1" strokeDasharray="3 4" />
          ) : (
            <g transform="translate(30 18) rotate(-90)">
              <WandShape />
            </g>
          )}
        </svg>
        <div className="flex flex-col gap-1">
          <p className="type-timecode text-brass">{labels.standKicker}</p>
          <p className="max-w-[44ch] text-sm leading-snug text-cream-muted">{labels.standHint}</p>
        </div>
        <button
          type="button"
          data-wand-control
          aria-pressed={active}
          onClick={(event) => {
            if (active) return drop();
            const box = event.currentTarget.getBoundingClientRect();
            take(event.detail === 0 ? { x: box.left + box.width / 2, y: box.top + box.height / 2 } : { x: event.clientX, y: event.clientY });
          }}
          className={`type-label inline-flex min-h-11 shrink-0 items-center gap-2 border px-5 text-cream transition-colors duration-(--dur-fast) sm:ml-auto ${
            active ? "border-brass/60 bg-velvet hover:border-brass" : "border-brass/60 bg-bordo hover:bg-bordo-deep"
          }`}
        >
          <WandSparkles aria-hidden="true" className="size-4 text-brass-light" />
          {active ? labels.drop : labels.take}
        </button>
      </div>
    </div>
  );
}

/** Dikey asa çizimi: uç (0,0), sap +y yönünde ~92px. Oymalı ceviz gövde, pirinç uç/bilezik, bordo taşlı topuz. */
function WandShape() {
  return (
    <g>
      <circle cx="0" cy="0" r="5.5" fill="url(#wand-glow)" />
      <path d="M-1 1 L1 1 L2.2 9 L-2.2 9 Z" fill="#C9A46C" />
      <path d="M-2.2 9 L2.2 9 L3.4 62 L-3.4 62 Z" fill="url(#wand-wood)" />
      <g stroke="#24140D" strokeWidth="0.7" opacity="0.75">
        <path d="M-2.4 18 L2.4 21" />
        <path d="M-2.7 27 L2.7 30" />
        <path d="M-2.9 36 L2.9 39" />
        <path d="M-3.1 45 L3.1 48" />
        <path d="M-3.3 54 L3.3 57" />
      </g>
      <rect x="-4.3" y="62" width="8.6" height="4" fill="#C9A46C" />
      <line x1="-4.3" y1="63.2" x2="4.3" y2="63.2" stroke="#F5D08A" strokeWidth="0.6" />
      <rect x="-4.6" y="66" width="9.2" height="20" rx="2" fill="url(#wand-grip)" />
      <g stroke="#1C0F09" strokeWidth="0.8" opacity="0.8">
        <path d="M-4.6 70 L4.6 74" />
        <path d="M-4.6 75 L4.6 79" />
        <path d="M-4.6 80 L4.6 84" />
      </g>
      <rect x="-4.3" y="86" width="8.6" height="2.6" fill="#C9A46C" />
      <circle cx="0" cy="92" r="4.2" fill="#C9A46C" stroke="#8A6A3C" strokeWidth="0.8" />
      <circle cx="0" cy="92" r="1.7" fill="#B8293D" />
      <circle cx="0" cy="0" r="1.5" fill="#FFF3D6" />
    </g>
  );
}

function WandDefs() {
  return (
    <defs>
      <radialGradient id="wand-glow">
        <stop offset="0" stopColor="#F5D08A" stopOpacity="0.95" />
        <stop offset="1" stopColor="#F5D08A" stopOpacity="0" />
      </radialGradient>
      <linearGradient id="wand-wood" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#3B2418" />
        <stop offset="0.45" stopColor="#7A5134" />
        <stop offset="1" stopColor="#40271B" />
      </linearGradient>
      <linearGradient id="wand-grip" x1="0" x2="1" y1="0" y2="0">
        <stop offset="0" stopColor="#2C1A11" />
        <stop offset="0.5" stopColor="#5E3C26" />
        <stop offset="1" stopColor="#2C1A11" />
      </linearGradient>
    </defs>
  );
}

/** İmleç asası: uç sol üstte (HOT, HOT), sap sağ alta 45° iner. */
function WandArt() {
  return (
    <svg width="76" height="76" viewBox="0 0 76 76" className="drop-shadow-[0_2px_3px_rgb(0_0_0/0.6)]">
      <WandDefs />
      <g transform={`translate(${HOT} ${HOT}) rotate(-45)`}>
        <WandShape />
      </g>
    </svg>
  );
}
