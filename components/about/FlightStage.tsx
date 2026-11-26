"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowRight, PlaneLanding } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { ScrollCue } from "@/components/about/ScrollCue";
import { ease } from "@/lib/motion";
import { HOLD_MS, type HoldState } from "@/lib/use-scene-hold";

export type FlightLabels = {
  title: string;
  sceneLabel: string;
  slate: string;
  petHint: string;
  petButton: string;
  flyHint: string;
  flyHintTouch: string;
  keysHint: string;
  petted: string;
  flying: string;
  landed: string;
  land: string;
  startNow: string;
  /** Sahnenin net çağrısı: "Uçmak için Şahgaga'yı sev". */
  call: string;
  /** Sahne altı yönlendirme: "Animasyondan çıkmak için kaydırın ↓". */
  exitHint: string;
  wizardAlt: string;
  idleAlt: string;
  happyAlt: string;
  flyAlt: string;
};

const IMG = {
  wizard: "/images/ui/buyucu.webp",
  idle: "/images/ui/sahgaga-bekle.webp",
  happy: "/images/ui/sahgaga-mutlu.webp",
  fly: "/images/ui/sahgaga-ucus.webp",
};

/** Keyifli süzülme: hız tavanı (px/s), mesafe kazancı, ivme yumuşaklığı ve titremesiz ölü bölge. */
const SPEED = 185;
const GAIN = 1.5;
const ACCEL = 2.2;
const DEADZONE = 18;
const PET_MS = 1300;
const KEY_STEP = 64;

type Phase = "idle" | "pet" | "fly" | "landing";
type Dust = { x: number; y: number; vx: number; vy: number; age: number; life: number; size: number; gold: boolean };

/** Sabit (SSR ile aynı) yıldız alanı. */
const STARS = Array.from({ length: 36 }, (_, i) => {
  const r = (n: number) => {
    const v = Math.sin(i * 12.9898 + n * 78.233) * 43758.5453;
    return v - Math.floor(v);
  };
  return { x: (r(1) * 100).toFixed(2), y: (r(2) * 74).toFixed(2), big: r(3) < 0.16, delay: (r(4) * 5).toFixed(2) };
});

/** Sevme anında yükselen kalp ve kıvılcımlar: [x kayması px, yükseklik px, gecikme s, tür]. */
const BURST: [number, number, number, "heart" | "spark"][] = [
  [-46, 96, 0, "heart"],
  [-14, 128, 0.12, "spark"],
  [18, 112, 0.06, "heart"],
  [50, 88, 0.2, "spark"],
  [-30, 70, 0.32, "spark"],
  [34, 140, 0.28, "heart"],
  [2, 82, 0.42, "heart"],
];

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), Math.max(min, max));

/**
 * Hakkımda › Neden Ben? › Uçuş sahnesi.
 * 1) Bekleme: büyücü solda, Şahgaga sakin nefes alır. 2) Sevme (~1.3 sn): büyücü yanına yürür,
 * Şahgaga mutlu karesiyle zıplar, kalpler yükselir. 3) Uçuş: imlece (dokunmatikte dokunulan noktaya)
 * yumuşak hız sınırlı süzülme; tek RAF döngüsü yalnızca transform yazar, arkada altın toz izi.
 * Ebeveyninin yüksekliğini doldurur (Neden Ben? sticky sahnesi); altta kontroller + kaydırma ipucu.
 * Sıfırlamak için ebeveyn `key` değiştirir (sahneden çıkınca uçuş temizce biter).
 * Reduced-motion: kesme geçişler, uçuş noktaya anında konar, iz ve salınım yok.
 */
export function FlightStage({ labels, contactHref, hold }: { labels: FlightLabels; contactHref: string; hold?: HoldState }) {
  const reduce = useReducedMotion() ?? false;
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  const stageRef = useRef<HTMLDivElement>(null);
  const wizardRef = useRef<HTMLDivElement>(null);
  const sahgagaRef = useRef<HTMLButtonElement>(null);
  const flyerRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [walkX, setWalkX] = useState(0);
  const [touch, setTouch] = useState(false);
  const [announce, setAnnounce] = useState("");
  const home = useRef({ x: 0, y: 0 });
  const sim = useRef({ x: 0, y: 0, tx: 0, ty: 0, vx: 0, vy: 0, dir: -1, face: -1, tilt: 0, t: 0, w: 0, h: 0 });
  const onLanded = useRef<() => void>(() => {});
  const airborne = phase === "fly" || phase === "landing";

  useEffect(() => {
    setTouch(window.matchMedia("(hover: none)").matches);
  }, []);

  /* ---------- 2) Sevme ---------- */
  const pet = () => {
    if (phase !== "idle") return;
    const stage = stageRef.current?.getBoundingClientRect();
    const sg = sahgagaRef.current?.getBoundingClientRect();
    const wz = wizardRef.current?.getBoundingClientRect();
    if (!stage || !sg || !wz) return;
    home.current = { x: sg.left - stage.left + sg.width / 2, y: sg.top - stage.top + sg.height / 2 };
    // Büyücü Şahgaga'nın sol kanadının hemen yanına yürür.
    setWalkX(sg.left + sg.width * 0.16 - (wz.left + wz.width * 0.78));
    setPhase("pet");
    setAnnounce(labels.petted);
  };

  useEffect(() => {
    if (phase !== "pet") return;
    const timer = window.setTimeout(() => {
      setPhase("fly");
      setAnnounce(labels.flying);
    }, reduce ? 600 : PET_MS);
    return () => clearTimeout(timer);
  }, [phase, reduce, labels.flying]);

  /* ---------- 3) Uçuş başlangıcı: Şahgaga'nın yerinden hafifçe yükselir ---------- */
  useLayoutEffect(() => {
    if (phase !== "fly") return;
    const flyer = flyerRef.current;
    const stage = stageRef.current;
    if (!flyer || !stage) return;
    const s = sim.current;
    // w === 0: ilk kalkış ya da inişten sonra yeni kalkış.
    if (s.w === 0) {
      s.w = flyer.offsetWidth;
      s.h = flyer.offsetHeight;
      s.x = home.current.x;
      s.y = home.current.y;
      s.vx = s.vy = 0;
      s.dir = s.face = -1;
      s.tilt = 0;
      s.tx = s.x;
      s.ty = clamp(s.y - stage.clientHeight * 0.16, s.h * 0.45, stage.clientHeight - s.h * 0.45);
      flyer.style.transform = `translate3d(${s.x - s.w / 2}px, ${s.y - s.h / 2}px, 0)`;
    }
  }, [phase]);

  const land = () => {
    if (phase !== "fly") return;
    const s = sim.current;
    s.tx = home.current.x;
    s.ty = home.current.y;
    setPhase("landing");
  };

  onLanded.current = () => {
    const s = sim.current;
    s.x = s.y = s.vx = s.vy = s.w = 0;
    setWalkX(0);
    setPhase("idle");
    setAnnounce(labels.landed);
  };

  /* ---------- Uçuş döngüsü (yalnızca havadayken ve sahne görünürken) ---------- */
  useEffect(() => {
    if (!airborne) return;
    const stage = stageRef.current;
    const flyer = flyerRef.current;
    const body = bodyRef.current;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!stage || !flyer || !body || !canvas || !ctx) return;

    const dust: Dust[] = [];
    let frame = 0;
    let last = 0;
    let emit = 0;
    let visible = true;
    let dpr = 1;

    const size = () => {
      dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(stage.clientWidth * dpr);
      canvas.height = Math.round(stage.clientHeight * dpr);
      const s = sim.current;
      s.w = flyer.offsetWidth;
      s.h = flyer.offsetHeight;
    };
    size();
    const resize = new ResizeObserver(size);
    resize.observe(stage);

    const tick = (now: number) => {
      const s = sim.current;
      const r = reduceRef.current;
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      s.t += dt;

      const dx = s.tx - s.x;
      const dy = s.ty - s.y;
      const dist = Math.hypot(dx, dy);
      if (r) {
        s.x = s.tx;
        s.y = s.ty;
        s.vx = s.vy = 0;
      } else if (dist < DEADZONE) {
        // Ölü bölge: hız sönümlenir, yön kilitlenir; hedef etrafında ileri-geri titreme olmaz.
        const k = Math.min(1, dt * 5);
        s.vx -= s.vx * k;
        s.vy -= s.vy * k;
        if (Math.hypot(s.vx, s.vy) < 3) s.vx = s.vy = 0;
      } else {
        const speed = Math.min(SPEED, dist * GAIN);
        const k = Math.min(1, dt * ACCEL);
        s.vx += ((dx / dist) * speed - s.vx) * k;
        s.vy += ((dy / dist) * speed - s.vy) * k;
      }
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      if (dist >= DEADZONE && Math.abs(s.vx) > 24) s.dir = Math.sign(s.vx);
      s.face = r ? s.dir : s.face + (s.dir - s.face) * Math.min(1, dt * 5);
      if (Math.abs(s.face - s.dir) < 0.01) s.face = s.dir;
      const tiltTarget = r ? 0 : (s.vx / SPEED) * 5 + (s.vy / SPEED) * s.dir * 7;
      s.tilt += (tiltTarget - s.tilt) * Math.min(1, dt * 4);
      const bob = r ? 0 : Math.sin(s.t * 2.1) * 5;

      flyer.style.transform = `translate3d(${s.x - s.w / 2}px, ${s.y - s.h / 2 + bob}px, 0)`;
      // Görsel sola bakar: sağa uçarken scaleX(-1); face yumuşak geçer.
      body.style.transform = `rotate(${s.tilt.toFixed(2)}deg) scaleX(${(-s.face).toFixed(3)})`;

      /* Altın tüy/toz izi */
      const moving = Math.hypot(s.vx, s.vy);
      if (!r && moving > 28) {
        emit += dt;
        while (emit > 0.05) {
          emit -= 0.05;
          dust.push({
            x: s.x - s.face * s.w * 0.34 + (Math.random() - 0.5) * 10,
            y: s.y + s.h * 0.12 + bob + (Math.random() - 0.5) * 10,
            vx: -s.vx * 0.08 + (Math.random() - 0.5) * 12,
            vy: -s.vy * 0.08 - 6 - Math.random() * 10,
            age: 0,
            life: 0.9 + Math.random() * 0.7,
            size: 1.2 + Math.random() * 2,
            gold: Math.random() < 0.6,
          });
        }
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (let i = dust.length - 1; i >= 0; i--) {
        const d = dust[i];
        d.age += dt;
        if (d.age >= d.life) {
          dust.splice(i, 1);
          continue;
        }
        d.x += d.vx * dt;
        d.y += d.vy * dt;
        const fade = 1 - d.age / d.life;
        ctx.globalAlpha = fade * 0.85;
        ctx.fillStyle = d.gold ? "#F5D08A" : "#C9A46C";
        ctx.beginPath();
        ctx.arc(d.x, d.y, d.size * (0.5 + fade * 0.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      if (phase === "landing" && Math.hypot(s.tx - s.x, s.ty - s.y) < DEADZONE && moving < 14) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        onLanded.current();
        return;
      }
      frame = visible ? requestAnimationFrame(tick) : 0;
    };

    const seen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible && !frame) {
        last = 0;
        frame = requestAnimationFrame(tick);
      }
    });
    seen.observe(stage);
    frame = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(frame);
      seen.disconnect();
      resize.disconnect();
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    };
  }, [airborne, phase]);

  /* ---------- Hedef: imleç, dokunuş, ok tuşları ---------- */
  const aim = useCallback((x: number, y: number) => {
    const stage = stageRef.current;
    if (!stage) return;
    const s = sim.current;
    s.tx = clamp(x, s.w * 0.45, stage.clientWidth - s.w * 0.45);
    s.ty = clamp(y, s.h * 0.45, stage.clientHeight - s.h * 0.45);
  }, []);

  const aimClient = (event: React.PointerEvent) => {
    if (phase !== "fly") return;
    const box = stageRef.current?.getBoundingClientRect();
    if (box) aim(event.clientX - box.left, event.clientY - box.top);
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (phase !== "fly") return;
    const s = sim.current;
    const step = { ArrowLeft: [-KEY_STEP, 0], ArrowRight: [KEY_STEP, 0], ArrowUp: [0, -KEY_STEP], ArrowDown: [0, KEY_STEP] }[event.key];
    if (!step) return;
    event.preventDefault();
    aim(s.tx + step[0], s.ty + step[1]);
  };

  const happy = phase === "pet";
  const hint = phase === "idle" ? null : phase === "fly" ? (touch ? labels.flyHintTouch : labels.flyHint) : null;

  return (
    <div className="flex h-full flex-col">
      <div
        ref={stageRef}
        role="group"
        aria-roledescription={labels.slate}
        aria-label={labels.sceneLabel}
        tabIndex={phase === "fly" ? 0 : -1}
        onKeyDown={onKeyDown}
        onPointerMove={(event) => {
          if (event.pointerType !== "touch") aimClient(event);
        }}
        onPointerDown={aimClient}
        className={`relative min-h-0 flex-1 touch-pan-y overflow-hidden bg-velvet -outline-offset-4 select-none ${
          phase === "fly" ? "cursor-crosshair" : ""
        }`}
      >
        {/* Gökyüzü: hafif yıldızlar + ufukta ince pirinç ışık */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          {STARS.map((star, i) => (
            <span
              key={i}
              className={`star-twinkle absolute rounded-full bg-cream ${star.big ? "size-[3px]" : "size-0.5"}`}
              style={{ left: `${star.x}%`, top: `${star.y}%`, animationDelay: `${star.delay}s` }}
            />
          ))}
          <span className="absolute inset-x-0 bottom-0 h-[42%] bg-[radial-gradient(ellipse_60%_80%_at_50%_100%,rgb(201_164_108/0.08),transparent_70%)]" />
          <span className="absolute inset-x-[6%] bottom-[12%] h-px bg-seam" />
        </div>

        <p aria-hidden="true" className="type-timecode absolute top-4 left-4 z-30 text-cream-muted md:top-5 md:left-5">
          {labels.slate}
        </p>
        <AnimatePresence>
          {hint && (
            <motion.p
              key={hint}
              aria-hidden="true"
              className="type-timecode absolute top-4 right-4 z-30 max-w-[16rem] text-right text-brass md:top-5 md:right-5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduce ? 0.15 : 0.4 }}
            >
              {hint}
              {!touch && <span className="mt-2 block text-cream-muted">{labels.keysHint}</span>}
            </motion.p>
          )}
        </AnimatePresence>

        {/* Net çağrı: bekleme ve sevme sırasında sahnenin tepesinde */}
        <motion.p
          className="pointer-events-none absolute inset-x-0 top-12 z-30 px-4 text-center font-display text-[clamp(1.75rem,5vw,4rem)] leading-[0.98] font-bold tracking-[-0.01em] text-cream uppercase [font-stretch:87.5%] md:top-16"
          initial={false}
          animate={{ opacity: airborne ? 0 : 1, y: airborne && !reduce ? -12 : 0 }}
          transition={{ duration: reduce ? 0.15 : 0.45, ease: ease.credit }}
        >
          {labels.call}
        </motion.p>

        <canvas ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 z-10 size-full" />

        {/* Büyücü: görsel sola bakar, Şahgaga'ya dönük (scaleX -1). */}
        <motion.div
          ref={wizardRef}
          aria-hidden={airborne}
          className="absolute bottom-[calc(12%-0.35rem)] left-[6%] z-20 aspect-[450/630] w-[clamp(4.25rem,11vw,7.25rem)] origin-bottom"
          initial={false}
          animate={{
            x: walkX,
            opacity: airborne ? 0 : 1,
            y: phase === "pet" && !reduce ? [0, -5, 0, -5, 0] : 0,
          }}
          transition={{
            x: { duration: reduce ? 0 : phase === "pet" ? 0.8 : 0, ease: ease.credit },
            y: { duration: 0.8 },
            opacity: { duration: reduce ? 0.15 : 0.3 },
          }}
        >
          <div className={`size-full -scale-x-100 ${reduce ? "" : "breathe"}`}>
            <Image src={IMG.wizard} alt={labels.wizardAlt} fill sizes="120px" className="object-contain" />
          </div>
        </motion.div>

        {/* Şahgaga (bekleme / mutlu) */}
        <motion.button
          ref={sahgagaRef}
          type="button"
          onClick={pet}
          disabled={phase !== "idle"}
          aria-label={labels.petButton}
          className="group absolute bottom-[calc(12%-1.4rem)] left-[50%] z-20 aspect-square w-[clamp(8rem,24vw,13.5rem)] cursor-pointer -outline-offset-4 disabled:cursor-default md:left-[54%]"
          initial={false}
          animate={{ opacity: airborne ? 0 : 1 }}
          transition={{ duration: reduce ? 0.15 : 0.35 }}
        >
          <AnimatePresence>
            {phase === "idle" && (
              <motion.span
                aria-hidden="true"
                className="type-timecode absolute bottom-[92%] left-1/2 w-[11rem] -translate-x-1/2 text-center text-brass"
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: reduce ? 0.15 : 0.5, ease: ease.credit }}
              >
                {labels.petHint}
                <span className="mx-auto mt-2 block h-3 w-px bg-brass/70" />
              </motion.span>
            )}
          </AnimatePresence>
          <motion.span
            className="absolute inset-0 block origin-bottom"
            animate={happy && !reduce ? { y: [0, -22, 0, -12, 0, -6, 0] } : { y: 0 }}
            transition={{ duration: 1.1, ease: "easeOut" }}
          >
            <span className={`absolute inset-0 block ${reduce || happy ? "" : "breathe"}`}>
              <Image
                src={IMG.idle}
                alt={happy ? "" : labels.idleAlt}
                fill
                sizes="220px"
                className={`object-contain transition-opacity duration-200 group-hover:brightness-110 ${happy ? "opacity-0" : "opacity-100"}`}
              />
              <Image
                src={IMG.happy}
                alt={happy ? labels.happyAlt : ""}
                fill
                sizes="220px"
                className={`object-contain transition-opacity duration-200 ${happy ? "opacity-100" : "opacity-0"}`}
              />
            </span>
          </motion.span>

          {/* Kalpler ve kıvılcımlar */}
          <AnimatePresence>
            {happy &&
              BURST.map(([dx, rise, delay, kind], i) => (
                <motion.svg
                  key={i}
                  aria-hidden="true"
                  viewBox="0 0 24 24"
                  className={`absolute top-[22%] left-1/2 ${kind === "heart" ? "size-4 md:size-5" : "size-3 md:size-4"}`}
                  initial={{ opacity: 0, x: 0, y: 0, scale: 0.5 }}
                  animate={
                    reduce
                      ? { opacity: [0, 1, 0], x: dx, y: -rise * 0.6, scale: 1 }
                      : { opacity: [0, 1, 1, 0], x: [0, dx * 0.6, dx], y: [0, -rise * 0.6, -rise], scale: [0.5, 1.1, 0.9] }
                  }
                  exit={{ opacity: 0 }}
                  transition={{ duration: reduce ? 0.6 : 1.15, delay: reduce ? 0 : delay, ease: "easeOut" }}
                >
                  {kind === "heart" ? (
                    <path
                      d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 2.9 4.5 6.6 4.5c2.1 0 3.5 1.2 4.4 2.6.9-1.4 2.3-2.6 4.4-2.6 3.7 0 5.7 3.9 4.2 7.3C19.5 16.4 12 21 12 21Z"
                      fill={i % 3 === 0 ? "#C9A46C" : "#B8293D"}
                    />
                  ) : (
                    <path d="M12 1.5 14 10l8.5 2-8.5 2-2 8.5-2-8.5-8.5-2 8.5-2 2-8.5Z" fill="#F5D08A" />
                  )}
                </motion.svg>
              ))}
          </AnimatePresence>
        </motion.button>

        {/* Uçan Şahgaga + büyücü */}
        {airborne && (
          <div ref={flyerRef} className="pointer-events-none absolute top-0 left-0 z-20 aspect-square w-[clamp(9rem,27vw,15rem)] will-change-transform">
            <motion.div
              className="size-full"
              initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: reduce ? 0.15 : 0.5, ease: ease.credit }}
            >
              <div ref={bodyRef} className="relative size-full will-change-transform">
                <Image src={IMG.fly} alt={labels.flyAlt} fill sizes="240px" className="object-contain" />
              </div>
            </motion.div>
          </div>
        )}

        <p aria-live="polite" className="sr-only">
          {announce}
        </p>
      </div>

      <div className="frame flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-seam py-3 md:py-4">
        <div className="flex flex-wrap gap-3">
        <button
          type="button"
          onClick={land}
          disabled={phase !== "fly"}
          className="type-label inline-flex min-h-11 items-center gap-3 border border-seam px-5 text-cream transition-colors duration-(--dur-fast) hover:border-brass disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:border-seam"
        >
          <PlaneLanding aria-hidden="true" className="size-4 text-brass" />
          {labels.land}
        </button>
        <Link
          href={contactHref}
          className="group type-label inline-flex min-h-11 items-center gap-3 border border-brass/70 bg-bordo px-5 text-cream transition-colors duration-(--dur-fast) hover:bg-bordo-deep"
        >
          {labels.startNow}
          <ArrowRight
            aria-hidden="true"
            className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-1 motion-reduce:transition-none"
          />
        </Link>
        </div>
        <ScrollCue text={labels.exitHint} hold={hold} holdMs={HOLD_MS.flight} />
      </div>
    </div>
  );
}
