"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Maximize2, RotateCcw, Sparkles, WandSparkles, X } from "lucide-react";
import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { MagicSpellCanvas, type MagicSpellHandle } from "@/components/motion/MagicSpellCanvas";
import type { Locale } from "@/lib/i18n";
import { ease } from "@/lib/motion";

type Img = { src: string; alt: string };

export type StageProject = {
  id: string;
  number: number;
  title: string;
  description: string;
  status: string;
  inProgress: boolean;
  /** pair: iki gerçek görsel · single: tek görsel (öncesi S/B eskiz filtresi) · slot: görsel henüz yok */
  mode: "pair" | "single" | "slot";
  before: Img;
  after: Img;
};

export type StageLabels = {
  sceneLabel: string;
  slate: string;
  course: string;
  hint: string;
  touchHint: string;
  castAll: string;
  casting: string;
  castOne: string;
  revert: string;
  inspect: string;
  close: string;
  sketch: string;
  final: string;
  castOn: string;
  revealed: string;
  reverted: string;
  wizardIdleAlt: string;
  wizardCastAlt: string;
  slotNote: string;
  slotLabel: string;
  itemLabel: string;
  before: string;
  after: string;
};

type Props = { items: StageProject[]; labels: StageLabels; locale: Locale };

const WIZARD = { idle: "/images/ui/buyucu.webp", cast: "/images/ui/buyucu-buyu.webp" };
/** buyucu*.webp (450×630) içinde ölçülen noktalar, kutu oranı cinsinden. Görsel sola bakar. */
const BODY_X = 0.65;
const FEET_Y = 0.946;
const TIP = { x: 0.253, y: 0.426 };

/** Yürüyüş (imleç takibi) ve koşu (yalnızca "Hepsine sırayla") yürüyüş parametreleri. */
const GAIT = {
  walk: { speed: 150, gain: 2.4, accel: 3.5, stride: 34, bob: 1.4, lean: 2, puff: false },
  sprint: { speed: 620, gain: 5.5, accel: 9, stride: 24, bob: 7, lean: 7, puff: true },
} as const;
/** Hedefe bu mesafeden yakınsa hareket ve yön kilitlenir: mikro salınım/titreme olmaz. */
const DEADZONE = 16;
const pad = (n: number) => String(n).padStart(2, "0");
const wait = (ms: number) => new Promise<void>((resolve) => window.setTimeout(resolve, ms));
const fill = (text: string, title: string) => text.replace("{title}", title);

type CardState = { revealed: boolean; instant: boolean; wave: number };

/**
 * Projeler › tek sinema sahnesi. Üstte yapışkan sahne şeridinde koşan chibi büyücü (sadece X ekseni),
 * altta 6 proje. Projeye tıklayınca büyücü durur, döner, savurur ve MagicSpellCanvas ile asasından
 * toz bulutu fırlatır; çarpmada kart dairesel dalgayla Öncesi → Sonrası olur.
 * Büyücü hareketi tek RAF döngüsünde, yalnızca transform yazarak (React render'ı yok) çalışır.
 */
export function ProjectsStage({ items, labels, locale }: Props) {
  const reduce = useReducedMotion() ?? false;
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  const sectionRef = useRef<HTMLElement>(null);
  const stripRef = useRef<HTMLDivElement>(null);
  const floorRef = useRef<HTMLDivElement>(null);
  const wizardRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const swingRef = useRef<HTMLDivElement>(null);
  const spellRef = useRef<MagicSpellHandle>(null);
  const frameRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const pointerType = useRef<string>("mouse");

  const [cards, setCards] = useState<CardState[]>(() => items.map(() => ({ revealed: false, instant: false, wave: 0 })));
  const [casting, setCasting] = useState(false);
  const [busy, setBusy] = useState(false);
  const [chain, setChain] = useState<number | null>(null);
  const [announce, setAnnounce] = useState("");
  const [touch, setTouch] = useState(false);
  const [inspect, setInspect] = useState<number | null>(null);
  const busyRef = useRef(false);

  /** Büyücünün fiziksel durumu: React dışında, her karede okunur/yazılır. */
  const sim = useRef({
    x: 0,
    target: 0,
    vel: 0,
    dir: -1,
    face: -1,
    phase: 0,
    step: 0,
    stripW: 0,
    wizW: 0,
    wizH: 0,
    ready: false,
    follow: true,
    /** true yalnızca "Hepsine sırayla" sırasında: hızlı koşu + ayak tozu. */
    sprint: false,
    arrive: null as null | (() => void),
  });

  useEffect(() => {
    setTouch(window.matchMedia("(hover: none)").matches);
  }, []);

  /* ---------- Ölçüler ---------- */
  const clampX = useCallback((x: number) => {
    const s = sim.current;
    const margin = s.wizW * 0.42;
    return Math.min(Math.max(x, margin), Math.max(margin, s.stripW - margin));
  }, []);

  const render = useCallback((time: number) => {
    const s = sim.current;
    const wizard = wizardRef.current;
    const body = bodyRef.current;
    if (!wizard || !body) return;
    const gait = s.sprint ? GAIT.sprint : GAIT.walk;
    const run = Math.min(1, Math.abs(s.vel) / (gait.speed * 0.6));
    const bob = -Math.abs(Math.sin(s.phase)) * gait.bob * run;
    const lean = -gait.lean * run;
    const breath = reduceRef.current ? 1 : 1 + 0.016 * Math.sin(time / 420) * (1 - run);
    wizard.style.transform = `translate3d(${s.x - s.wizW * BODY_X}px, ${(1 - FEET_Y) * 100}%, 0)`;
    // Görsel sola bakar: sağa koşarken scaleX(-1). face yumuşak geçer (çizgi film dönüşü).
    body.style.transform = `scaleX(${-s.face}) translateY(${bob}px) rotate(${lean}deg) scaleY(${breath})`;
  }, []);

  useEffect(() => {
    const strip = stripRef.current;
    const wizard = wizardRef.current;
    if (!strip || !wizard) return;
    const measure = () => {
      const s = sim.current;
      s.stripW = strip.clientWidth;
      s.wizW = wizard.offsetWidth;
      s.wizH = wizard.offsetHeight;
      if (!s.ready) {
        s.x = s.target = s.stripW / 2;
        s.ready = true;
      }
      s.x = clampX(s.x);
      s.target = clampX(s.target);
      render(performance.now());
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(strip);
    observer.observe(wizard);
    return () => observer.disconnect();
  }, [clampX, render]);

  /* ---------- Koşu döngüsü (yalnızca sahne görünürken) ---------- */
  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    let frame = 0;
    let last = 0;
    let visible = false;

    const footPuff = () => {
      const s = sim.current;
      const strip = stripRef.current?.getBoundingClientRect();
      const floor = floorRef.current?.getBoundingClientRect();
      if (!strip || !floor) return;
      spellRef.current?.puff({ x: strip.left + s.x - s.dir * s.wizW * 0.06, y: floor.top - 2 }, s.dir);
    };

    const tick = (now: number) => {
      const s = sim.current;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      if (reduceRef.current) {
        s.x = s.target;
        s.vel = 0;
      } else {
        const gait = s.sprint ? GAIT.sprint : GAIT.walk;
        const dx = s.target - s.x;
        if (Math.abs(dx) < DEADZONE) {
          // Kilit: hız sıfır, yön sabit; hedef ölü bölgedeyken hiçbir şey kıpırdamaz.
          s.vel = 0;
        } else {
          const desired = Math.max(-gait.speed, Math.min(gait.speed, dx * gait.gain));
          s.vel += (desired - s.vel) * Math.min(1, dt * gait.accel);
          s.x += s.vel * dt;
          if (Math.abs(s.vel) > 20) s.dir = Math.sign(dx);
        }
        s.face += (s.dir - s.face) * Math.min(1, dt * 16);
        if (Math.abs(s.face - s.dir) < 0.01) s.face = s.dir;
        if (s.vel !== 0) {
          s.phase += (Math.abs(s.vel) * dt * Math.PI) / gait.stride;
          const step = Math.floor(s.phase / Math.PI);
          if (step !== s.step) {
            s.step = step;
            if (gait.puff) footPuff();
          }
        } else {
          // Durunca adım yumuşakça yere iner
          s.phase += (Math.round(s.phase / Math.PI) * Math.PI - s.phase) * Math.min(1, dt * 12);
        }
      }
      if (s.arrive && Math.abs(s.target - s.x) < DEADZONE) {
        const done = s.arrive;
        s.arrive = null;
        done();
      }
      render(now);
      frame = visible ? requestAnimationFrame(tick) : 0;
    };

    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    });
    observer.observe(section);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [render]);

  const onPointerMove = (event: React.PointerEvent) => {
    if (event.pointerType === "touch" || reduceRef.current) return;
    const s = sim.current;
    const strip = stripRef.current;
    if (!s.follow || !strip) return;
    s.target = clampX(event.clientX - strip.getBoundingClientRect().left);
  };

  const runTo = (x: number) =>
    new Promise<void>((resolve) => {
      const s = sim.current;
      s.target = clampX(x);
      if (reduceRef.current || Math.abs(s.target - s.x) < DEADZONE) {
        if (reduceRef.current) s.x = s.target;
        render(performance.now());
        resolve();
        return;
      }
      s.arrive?.();
      s.arrive = resolve;
    });

  /* ---------- Büyü ---------- */
  const setCard = (index: number, patch: Partial<CardState>) =>
    setCards((prev) => prev.map((card, i) => (i === index ? { ...card, ...patch } : card)));

  const castOn = async (index: number, runFirst: boolean) => {
    const frame = frameRefs.current[index];
    const strip = stripRef.current;
    const floor = floorRef.current;
    if (!frame || !strip || !floor) return;
    const s = sim.current;
    const r = reduceRef.current;

    // Kart görünür değilse ortala (sırayla büyüde aşağıdaki kartlar)
    const box = frame.getBoundingClientRect();
    if (box.top < 0 || box.bottom > window.innerHeight) {
      frame.scrollIntoView({ block: "center", behavior: r ? "auto" : "smooth" });
      await wait(r ? 0 : 520);
    }

    const target = () => {
      const b = frame.getBoundingClientRect();
      return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
    };

    if (runFirst) {
      await runTo(target().x - strip.getBoundingClientRect().left);
    } else {
      // 1) Anında dur
      s.target = s.x;
      s.vel = 0;
      s.arrive?.();
      s.arrive = null;
    }

    // Projeye dön
    const stripBox = strip.getBoundingClientRect();
    const aim = target();
    const dx = aim.x - (stripBox.left + s.x);
    if (Math.abs(dx) >= DEADZONE) s.dir = Math.sign(dx);
    if (r) s.face = s.dir;

    // Yeniden büyü: önce anında öncesine dön
    setCard(index, { revealed: false, instant: true });

    // 2) Savurma + büyü karesi
    setCasting(true);
    if (!r) {
      swingRef.current?.animate(
        [{ rotate: "0deg" }, { rotate: "9deg", offset: 0.35 }, { rotate: "-7deg", offset: 0.75 }, { rotate: "0deg" }],
        { duration: 420, easing: "cubic-bezier(0.16, 1, 0.3, 1)" },
      );
      await wait(230);
    }

    // 3) Asa ucundan toz bulutu
    const floorTop = floor.getBoundingClientRect().top;
    const now = strip.getBoundingClientRect();
    const tip = {
      x: now.left + s.x + s.dir * (BODY_X - TIP.x) * s.wizW,
      y: floorTop - (FEET_Y - TIP.y) * s.wizH,
    };
    await spellRef.current?.cast(tip, target());

    // 4) Çarpma: dairesel dalgayla sonrası
    setCards((prev) => prev.map((card, i) => (i === index ? { revealed: true, instant: false, wave: card.wave + 1 } : card)));
    setAnnounce(fill(labels.revealed, items[index].title));
    await wait(r ? 120 : 520);
    setCasting(false);
  };

  const run = async (task: () => Promise<void>) => {
    if (busyRef.current) return;
    busyRef.current = true;
    setBusy(true);
    sim.current.follow = false;
    try {
      await task();
    } finally {
      sim.current.follow = true;
      busyRef.current = false;
      setBusy(false);
      setChain(null);
    }
  };

  const castSingle = (index: number) => run(() => castOn(index, pointerType.current === "touch"));

  const castAll = () =>
    run(async () => {
      sim.current.sprint = true;
      try {
        for (let i = 0; i < items.length; i++) {
          setChain(i);
          await castOn(i, true);
          await wait(reduceRef.current ? 80 : 160);
        }
      } finally {
        sim.current.sprint = false;
      }
    });

  const revert = (index: number) => {
    if (busyRef.current) return;
    setCard(index, { revealed: false, instant: false });
    setAnnounce(fill(labels.reverted, items[index].title));
  };

  const hint = touch ? labels.touchHint : labels.hint;

  return (
    <section
      ref={sectionRef}
      aria-label={labels.sceneLabel}
      className="pb-24 xl:pb-40"
      onPointerMove={onPointerMove}
      onPointerDown={(event) => {
        pointerType.current = event.pointerType;
      }}
    >
      <div className="frame">
        <div className="relative border border-seam">
          {/* SAHNE ŞERİDİ: kartlar kayarken üstte yapışık kalır; büyücü yalnızca X ekseninde koşar. */}
          <div
            ref={stripRef}
            className="sticky top-(--header-h) z-20 h-40 overflow-hidden border-b border-seam bg-velvet md:h-52"
          >
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_46%_90%_at_50%_100%,rgb(201_164_108/0.09),transparent_70%)]"
            />
            <div className="relative z-10 flex items-start justify-between gap-3 p-3 md:p-5">
              <div>
                <p className="type-timecode text-cream-muted">{labels.slate}</p>
                <p className="type-timecode mt-2 hidden text-brass sm:block">{labels.course}</p>
              </div>
              <button
                type="button"
                onClick={castAll}
                disabled={busy}
                className="group type-label inline-flex min-h-11 shrink-0 items-center gap-2 border border-brass/60 bg-bordo px-3 text-cream transition-colors duration-(--dur-fast) hover:bg-bordo-deep disabled:cursor-wait disabled:border-seam disabled:bg-wine md:gap-3 md:px-5"
              >
                <WandSparkles aria-hidden="true" className="size-4 text-brass-light" />
                <span className="max-w-[16ch] text-left leading-tight sm:max-w-none">
                  {chain !== null ? `${labels.casting} ${pad(chain + 1)}/${pad(items.length)}` : labels.castAll}
                </span>
              </button>
            </div>

            {/* Sahne zemini + rampa ışıkları */}
            <div ref={floorRef} aria-hidden="true" className="absolute inset-x-0 bottom-7 h-px bg-brass/35 md:bottom-8">
              <div className="absolute inset-x-0 top-1.5 flex justify-between px-3 md:px-5">
                {Array.from({ length: 24 }, (_, i) => (
                  <span key={i} className={`size-0.5 bg-brass/50 ${i % 2 ? "hidden md:block" : ""}`} />
                ))}
              </div>
            </div>
            <p className="type-timecode absolute bottom-2 left-3 z-10 text-cream-muted md:left-5">{hint}</p>

            {/* BÜYÜCÜ */}
            <div
              ref={wizardRef}
              className="absolute bottom-7 left-0 aspect-[450/630] h-24 will-change-transform md:bottom-8 md:h-36"
            >
              <div ref={bodyRef} className="size-full origin-[65%_94.6%] will-change-transform">
                <div ref={swingRef} className="relative size-full origin-[65%_90%]">
                  <Image
                    src={WIZARD.idle}
                    alt={labels.wizardIdleAlt}
                    fill
                    priority
                    sizes="110px"
                    className={`object-contain transition-opacity duration-150 ${casting ? "opacity-0" : "opacity-100"}`}
                  />
                  <Image
                    src={WIZARD.cast}
                    alt={casting ? labels.wizardCastAlt : ""}
                    fill
                    priority
                    sizes="110px"
                    className={`object-contain transition-opacity duration-150 ${casting ? "opacity-100" : "opacity-0"}`}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* PROJELER */}
          <ol className="grid gap-px bg-seam md:grid-cols-2 xl:grid-cols-3">
            {items.map((project, index) => (
              <li key={project.id} className="bg-velvet">
                <ProjectCard
                  project={project}
                  total={items.length}
                  state={cards[index]}
                  labels={labels}
                  reduce={reduce}
                  busy={busy}
                  frameRef={(el) => {
                    frameRefs.current[index] = el;
                  }}
                  onCast={() => castSingle(index)}
                  onRevert={() => revert(index)}
                  onInspect={() => setInspect(index)}
                />
              </li>
            ))}
          </ol>
        </div>
      </div>

      <MagicSpellCanvas ref={spellRef} className="fixed inset-0 z-40 size-full" />

      {inspect !== null && (
        <Lightbox
          project={items[inspect]}
          initialRevealed={cards[inspect].revealed}
          labels={labels}
          locale={locale}
          onClose={() => {
            const index = inspect;
            setInspect(null);
            frameRefs.current[index]?.focus({ preventScroll: true });
          }}
        />
      )}

      <p aria-live="polite" className="sr-only">
        {announce}
      </p>
    </section>
  );
}

/* ---------------------------------------------------------------- */

type CardProps = {
  project: StageProject;
  total: number;
  state: CardState;
  labels: StageLabels;
  reduce: boolean;
  busy: boolean;
  frameRef: (el: HTMLButtonElement | null) => void;
  onCast: () => void;
  onRevert: () => void;
  onInspect: () => void;
};

function ProjectCard({ project, total, state, labels, reduce, busy, frameRef, onCast, onRevert, onInspect }: CardProps) {
  const { revealed, instant, wave } = state;

  return (
    <article id={project.id} className="group flex h-full scroll-mt-[calc(var(--header-h)+14rem)] flex-col p-4 md:p-6">
      <div className="flex items-center justify-between gap-3">
        <p className="type-timecode text-cream-muted">
          {labels.itemLabel} {pad(project.number)} / {pad(total)}
        </p>
        <p className={`type-timecode ${project.inProgress ? "text-brass" : "text-cream-muted"}`}>{project.status}</p>
      </div>

      <button
        ref={frameRef}
        type="button"
        onClick={onCast}
        disabled={busy}
        aria-label={fill(labels.castOn, project.title)}
        className="relative mt-4 block aspect-[4/3] w-full cursor-pointer overflow-hidden border border-seam bg-wine text-left transition-colors duration-(--dur-fast) hover:border-brass/70 disabled:cursor-wait"
      >
        <Layers project={project} labels={labels} revealed={revealed} instant={instant} reduce={reduce} sizes="(min-width: 80rem) 30vw, (min-width: 48rem) 45vw, 100vw" />
        {!reduce && wave > 0 && (
          <motion.span
            key={wave}
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-1/2 size-[140%] -translate-1/2 rounded-full border border-brass-light/70"
            initial={{ scale: 0, opacity: 0.9 }}
            animate={{ scale: 1.1, opacity: 0 }}
            transition={{ duration: 1, ease: ease.credit }}
          />
        )}
        <span className="type-timecode absolute top-3 left-3 bg-velvet/85 px-2 py-1 text-cream">
          {revealed ? labels.after : labels.before}
        </span>
      </button>

      <h2 className="type-heading mt-5">{project.title}</h2>
      <p className="mt-2 max-w-[48ch] text-cream-muted">{project.description}</p>
      {project.mode === "slot" && <p className="type-timecode mt-3 leading-relaxed text-brass">{labels.slotLabel}</p>}

      <div className="mt-auto flex flex-wrap gap-x-6 pt-5">
        <button
          type="button"
          onClick={revealed ? onRevert : onCast}
          disabled={busy}
          className="type-label inline-flex min-h-11 items-center gap-2 text-cream underline decoration-brass decoration-1 underline-offset-[0.4em] transition-[text-decoration-thickness] hover:decoration-2 disabled:opacity-50"
        >
          {revealed ? <RotateCcw aria-hidden="true" className="size-4 text-brass" /> : <Sparkles aria-hidden="true" className="size-4 text-brass" />}
          {revealed ? labels.revert : labels.castOne}
        </button>
        <button
          type="button"
          onClick={onInspect}
          aria-haspopup="dialog"
          className="type-label inline-flex min-h-11 items-center gap-2 text-cream underline decoration-brass decoration-1 underline-offset-[0.4em] transition-[text-decoration-thickness] hover:decoration-2"
        >
          <Maximize2 aria-hidden="true" className="size-4 text-brass" />
          {labels.inspect}
        </button>
      </div>
    </article>
  );
}

/* ---------- Öncesi / Sonrası katmanları ---------- */

type LayersProps = {
  project: StageProject;
  labels: StageLabels;
  revealed: boolean;
  instant: boolean;
  reduce: boolean;
  sizes: string;
  contain?: boolean;
};

function Layers({ project, labels, revealed, instant, reduce, sizes, contain }: LayersProps) {
  const fit = contain ? "object-contain" : "object-cover";
  const shown = reduce
    ? { opacity: revealed ? 1 : 0 }
    : { clipPath: revealed ? "circle(75% at 50% 50%)" : "circle(0% at 50% 50%)" };
  const transition = instant ? { duration: 0 } : { duration: reduce ? 0.2 : revealed ? 0.95 : 0.6, ease: ease.cut };

  return (
    <>
      <div className="absolute inset-0" aria-hidden={revealed}>
        {project.mode === "slot" ? (
          <SlotArt id={project.id} label={labels.sketch} note={labels.slotNote} alt={project.before.alt} final={false} />
        ) : (
          <>
            <Image
              src={project.before.src}
              alt={`${project.before.alt} (${labels.before})`}
              fill
              sizes={sizes}
              className={`${fit} ${project.mode === "single" ? "brightness-[1.06] contrast-[1.4] grayscale sepia-[0.12]" : ""}`}
            />
            {project.mode === "single" && (
              <span
                aria-hidden="true"
                className="absolute inset-0 bg-[repeating-linear-gradient(115deg,rgb(13_10_11/0.22)_0_1px,transparent_1px_4px)] mix-blend-multiply"
              />
            )}
          </>
        )}
      </div>
      <motion.div
        className="absolute inset-0"
        aria-hidden={!revealed}
        initial={false}
        animate={shown}
        transition={transition}
        style={{ willChange: reduce ? "opacity" : "clip-path" }}
      >
        {project.mode === "slot" ? (
          <SlotArt id={project.id} label={labels.final} note={labels.slotNote} alt={project.after.alt} final />
        ) : (
          <Image src={project.after.src} alt={`${project.after.alt} (${labels.after})`} fill sizes={sizes} className={fit} />
        )}
      </motion.div>
    </>
  );
}

/** Görsel henüz yokken: projeye özgü çizgi eskiz → dolgulu final önizlemesi. Sahte fotoğraf yok. */
function SlotArt({ id, label, note, alt, final }: { id: string; label: string; note: string; alt: string; final: boolean }) {
  const line = final ? "#C9A46C" : "#A6969A";
  const dash = final ? undefined : "4 5";
  const fillA = final ? "#B8293D" : "none";
  const fillB = final ? "#C9A46C" : "none";
  const fillC = final ? "#2D2024" : "none";

  return (
    <div
      role="img"
      aria-label={`${alt} · ${label}`}
      className={`relative size-full ${
        final ? "bg-wine" : "bg-velvet bg-[repeating-linear-gradient(135deg,var(--color-seam)_0_1px,transparent_1px_12px)]"
      }`}
    >
      <svg viewBox="0 0 400 300" className="absolute inset-0 size-full" aria-hidden="true">
        {/* Üçte bir kılavuz çizgileri */}
        <g stroke="#2D2024" strokeWidth="1">
          <line x1="133" y1="0" x2="133" y2="300" />
          <line x1="267" y1="0" x2="267" y2="300" />
          <line x1="0" y1="100" x2="400" y2="100" />
          <line x1="0" y1="200" x2="400" y2="200" />
        </g>
        <g stroke={line} strokeWidth="1.5" strokeDasharray={dash} strokeLinejoin="round">
          {id === "image-stack" ? (
            <>
              <rect x="112" y="86" width="168" height="118" fill={fillC} opacity={final ? 0.9 : 1} />
              <rect x="124" y="98" width="168" height="118" fill={fillC} />
              <rect x="136" y="110" width="168" height="118" fill={fillA} fillOpacity={final ? 0.85 : 0} />
              <path d="M150 200 L200 150 L232 182 L256 160 L290 200 Z" fill={fillB} fillOpacity={final ? 0.9 : 0} />
            </>
          ) : id === "smart-object" ? (
            <>
              <rect x="96" y="62" width="208" height="140" fill={fillC} />
              <rect x="110" y="76" width="180" height="112" fill={fillA} fillOpacity={final ? 0.85 : 0} />
              <path d="M70 202 H330 L314 222 H86 Z" fill={fillB} fillOpacity={final ? 0.9 : 0} />
              <circle cx="200" cy="132" r="22" fill={fillB} fillOpacity={final ? 0.95 : 0} />
            </>
          ) : (
            <>
              <circle cx="267" cy="100" r="34" fill={fillB} fillOpacity={final ? 0.95 : 0} />
              <path d="M0 230 L120 150 L190 200 L260 160 L400 240 V300 H0 Z" fill={fillA} fillOpacity={final ? 0.85 : 0} />
            </>
          )}
        </g>
      </svg>
      <span className="type-timecode absolute right-3 bottom-3 bg-velvet/85 px-2 py-1 text-cream">
        {label}
      </span>
      <span className="sr-only">{note}</span>
    </div>
  );
}

/* ---------- Lightbox ---------- */

function Lightbox({
  project,
  initialRevealed,
  labels,
  locale,
  onClose,
}: {
  project: StageProject;
  initialRevealed: boolean;
  labels: StageLabels;
  locale: Locale;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const reduce = useReducedMotion() ?? false;
  const [revealed, setRevealed] = useState(initialRevealed);

  useEffect(() => {
    const dialog = ref.current;
    if (!dialog) return;
    dialog.showModal();
    return () => {
      if (dialog.open) dialog.close();
    };
  }, []);

  return (
    <dialog
      ref={ref}
      lang={locale}
      aria-labelledby={`${project.id}-lightbox`}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="m-auto max-h-[92svh] w-[calc(100%-2rem)] max-w-5xl overflow-y-auto border border-seam bg-velvet p-0 text-cream backdrop:bg-velvet/90"
    >
      <div className="p-4 md:p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="type-timecode text-cream-muted">
              {labels.itemLabel} {pad(project.number)} · {project.status}
            </p>
            <h2 id={`${project.id}-lightbox`} className="type-heading mt-3">
              {project.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="type-label inline-flex min-h-11 shrink-0 items-center gap-2 border border-seam px-4 transition-colors duration-(--dur-fast) hover:border-brass"
          >
            {labels.close}
            <X aria-hidden="true" className="size-4" />
          </button>
        </div>

        <div className="relative mt-5 aspect-[4/3] w-full overflow-hidden border border-seam bg-wine">
          <Layers project={project} labels={labels} revealed={revealed} instant={false} reduce={reduce} sizes="(min-width: 64rem) 64rem, 100vw" contain />
        </div>

        <div className="mt-5 flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <p className="max-w-[60ch] text-cream-muted">{project.description}</p>
          <div role="group" aria-label={`${labels.before} / ${labels.after}`} className="flex shrink-0 border border-seam">
            {[false, true].map((value) => (
              <button
                key={String(value)}
                type="button"
                aria-pressed={revealed === value}
                onClick={() => setRevealed(value)}
                className={`type-label min-h-11 px-5 transition-colors duration-(--dur-fast) ${
                  revealed === value ? "bg-bordo text-cream" : "text-cream-muted hover:text-cream"
                }`}
              >
                {value ? labels.after : labels.before}
              </button>
            ))}
          </div>
        </div>
      </div>
    </dialog>
  );
}
