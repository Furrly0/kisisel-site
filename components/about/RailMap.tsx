"use client";

import {
  animate,
  motion,
  useInView,
  useMotionValue,
  useMotionValueEvent,
  useReducedMotion,
  useTransform,
  type MotionValue,
} from "framer-motion";
import {
  CircleDashed,
  Cpu,
  Flag,
  Hourglass,
  Map as MapIcon,
  Repeat,
  Search,
  Target,
  Unlink,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { ease } from "@/lib/motion";

type Stop = { title: string; text: string };
type Rail = { label: string; end: string; stops: Stop[] };
type Focus = "both" | "classic" | "right";
type Kind = "classic" | "right";

export type RailLabels = {
  figureLabel: string;
  focusLabel: string;
  focus: Record<Focus, string>;
  start: string;
  classic: Rail;
  right: Rail;
};

/** Ortak saat: iki işaretçi aynı turda yarışır (saniye). */
const LOOP = 11;
/** Tur içinde (0–1) hareketin başladığı / işaretçilerin söndüğü an. */
const T0 = 0.03;
const T_OUT = 0.97;
/** Klasik yol hedefe turun sonunda, doğru yol ilk yarısında varır. */
const CLASSIC_END = 0.93;
const RIGHT_END = 0.42;

const ICONS: Record<Kind, { stops: LucideIcon[]; end: LucideIcon }> = {
  classic: { stops: [Search, Repeat, Unlink, Hourglass], end: CircleDashed },
  right: { stops: [MapIcon, Cpu, Zap], end: Target },
};

const COLOR = {
  ash: "#A6969A",
  bordo: "#B8293D",
  brass: "#C9A46C",
  brassLight: "#F5D08A",
};

/**
 * Doğru Yol Şeması: aynı ihtiyaçtan çıkan iki hat, kadrajlı ve ızgaralı bir sahnede canlı karşılaştırılır.
 * Klasik hat (üst) kırıklı, engelli ve kesik; işaretçi engel ve duraklarda takılıp yavaşlar.
 * Doğru yol (alt) tek parlak pirinç hat; ışık izi duraklara takılmadan hedefe akar.
 * Hat, DOM'daki düğümlerin ölçülen merkezlerinden çizilir (masaüstünde yatay, mobilde dikey).
 * Altta iki kompakt özet kartı mevcut metinleri taşır. Reduced-motion: statik, tam görünür.
 */
export function RailMap({ labels }: { labels: RailLabels }) {
  const [focus, setFocus] = useState<Focus>("both");
  const reduce = useReducedMotion() ?? false;
  const options: Focus[] = ["both", "classic", "right"];
  const stageRef = useRef<HTMLElement>(null);
  const inView = useInView(stageRef, { amount: 0.2 });
  const clock = useMotionValue(0);

  useEffect(() => {
    if (reduce || !inView) return;
    const controls = animate(clock, [0, 1], { duration: LOOP, ease: "linear", repeat: Infinity, delay: 1.2 });
    return () => controls.stop();
  }, [inView, reduce, clock]);

  const dimOf = (kind: Kind) => (kind === "classic" ? focus === "right" : focus === "classic");

  return (
    <div>
      <div role="group" aria-label={labels.focusLabel} className="inline-flex max-w-full border border-seam bg-wine/70 p-1">
        {options.map((key) => {
          const on = focus === key;
          return (
            <button
              key={key}
              type="button"
              aria-pressed={on}
              onClick={() => setFocus(key)}
              className={`type-label relative min-h-11 px-3.5 -outline-offset-4 transition-colors duration-(--dur-fast) sm:px-6 ${
                on ? "text-cream" : "text-cream-muted hover:text-cream"
              }`}
            >
              {on && (
                <motion.span
                  aria-hidden="true"
                  layoutId="ray-odak"
                  transition={{ duration: reduce ? 0 : 0.4, ease: ease.credit }}
                  className="absolute inset-0 border border-brass/55 bg-bordo/15"
                >
                  <span className="absolute inset-x-3 -bottom-px h-0.5 bg-brass" />
                </motion.span>
              )}
              <span className="relative flex items-center gap-2">
                <span
                  aria-hidden="true"
                  className={`size-1.5 rotate-45 transition-colors duration-(--dur-fast) ${on ? "bg-brass" : "bg-seam"}`}
                />
                {labels.focus[key]}
              </span>
            </button>
          );
        })}
      </div>

      <figure
        ref={stageRef}
        aria-label={labels.figureLabel}
        className="relative mt-8 overflow-hidden border border-seam bg-wine px-5 pt-8 pb-10 md:mt-10 md:px-10 md:pt-10 md:pb-14 xl:px-14"
      >
        {/* Hafif ızgara + 35mm kadraj köşeleri */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgb(201_164_108/0.05)_1px,transparent_1px),linear-gradient(90deg,rgb(201_164_108/0.05)_1px,transparent_1px)] bg-size-[40px_40px] [mask-image:radial-gradient(ellipse_at_50%_45%,black_35%,transparent_85%)]"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_30%_100%,rgb(201_164_108/0.07),transparent_60%)]"
        />
        <Corners />

        <p className="type-timecode relative flex items-center gap-3 text-cream-muted">
          <span aria-hidden="true" className="grid size-7 place-items-center border border-cream-muted/50 text-cream">
            <Flag className="size-3.5" />
          </span>
          {labels.start}
        </p>

        <div className="relative mt-8 grid gap-12 md:mt-10 md:gap-14">
          <Lane rail={labels.classic} kind="classic" dim={dimOf("classic")} lit={focus === "classic"} reduce={reduce} clock={clock} />
          <span aria-hidden="true" className="block h-px bg-[linear-gradient(90deg,transparent,var(--color-seam)_15%,var(--color-seam)_85%,transparent)]" />
          <Lane rail={labels.right} kind="right" dim={dimOf("right")} lit={focus === "right"} reduce={reduce} clock={clock} />
        </div>
      </figure>

      <div className="mt-6 grid gap-4 md:mt-8 md:grid-cols-2 md:gap-6">
        <SummaryCard rail={labels.classic} kind="classic" dim={dimOf("classic")} reduce={reduce} />
        <SummaryCard rail={labels.right} kind="right" dim={dimOf("right")} reduce={reduce} />
      </div>
    </div>
  );
}

function Corners() {
  const base = "pointer-events-none absolute size-4 border-brass/70 md:size-5";
  return (
    <>
      <span aria-hidden="true" className={`${base} top-2.5 left-2.5 border-t border-l`} />
      <span aria-hidden="true" className={`${base} top-2.5 right-2.5 border-t border-r`} />
      <span aria-hidden="true" className={`${base} bottom-2.5 left-2.5 border-b border-l`} />
      <span aria-hidden="true" className={`${base} right-2.5 bottom-2.5 border-r border-b`} />
    </>
  );
}

/* ---------- Geometri ---------- */

type Pt = { x: number; y: number };
type Geo = {
  w: number;
  h: number;
  horizontal: boolean;
  pts: Pt[];
  cum: number[];
  total: number;
  /** Düğümlerin ve engellerin hat üzerindeki konumu (0–1). */
  nodeAt: number[];
  obstacles: { at: number; p: Pt }[];
};

const offsetWithin = (el: HTMLElement, root: HTMLElement) => {
  let x = 0;
  let y = 0;
  let node: HTMLElement | null = el;
  while (node && node !== root) {
    x += node.offsetLeft;
    y += node.offsetTop;
    node = node.offsetParent as HTMLElement | null;
  }
  return { x: x + el.offsetWidth / 2, y: y + el.offsetHeight / 2 };
};

function buildGeo(root: HTMLElement, nodes: HTMLElement[], kind: Kind): Geo | null {
  if (!nodes.length || !root.offsetWidth) return null;
  const centers = nodes.map((el) => offsetWithin(el, root));
  const first = centers[0];
  const last = centers[centers.length - 1];
  const horizontal = Math.abs(last.x - first.x) > Math.abs(last.y - first.y);
  const pts: Pt[] = [horizontal ? { x: 0, y: first.y } : { x: first.x, y: 0 }];
  const nodeIdx: number[] = [];
  const obstacleIdx: number[] = [];
  const amp = horizontal ? 15 : 9;

  centers.forEach((c, i) => {
    const prev = pts[pts.length - 1];
    if (kind === "classic") {
      // Kırıklı viraj: iki karşıt sapma, ilki "engel".
      const dx = c.x - prev.x;
      const dy = c.y - prev.y;
      const len = Math.hypot(dx, dy) || 1;
      const nx = (-dy / len) * amp;
      const ny = (dx / len) * amp;
      const sign = i % 2 === 0 ? 1 : -1;
      pts.push({ x: prev.x + dx * 0.36 + nx * sign, y: prev.y + dy * 0.36 + ny * sign });
      obstacleIdx.push(pts.length - 1);
      pts.push({ x: prev.x + dx * 0.68 - nx * sign * 0.6, y: prev.y + dy * 0.68 - ny * sign * 0.6 });
    }
    pts.push(c);
    nodeIdx.push(pts.length - 1);
  });

  const cum = [0];
  for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].y - pts[i - 1].y));
  const total = cum[cum.length - 1] || 1;
  return {
    w: root.offsetWidth,
    h: root.offsetHeight,
    horizontal,
    pts,
    cum,
    total,
    nodeAt: nodeIdx.map((i) => cum[i] / total),
    obstacles: obstacleIdx.map((i) => ({ at: cum[i] / total, p: pts[i] })),
  };
}

function pointAt(geo: Geo, f: number): Pt {
  const d = Math.min(1, Math.max(0, f)) * geo.total;
  let i = 1;
  while (i < geo.cum.length - 1 && geo.cum[i] < d) i++;
  const a = geo.pts[i - 1];
  const b = geo.pts[i];
  const span = geo.cum[i] - geo.cum[i - 1] || 1;
  const k = (d - geo.cum[i - 1]) / span;
  return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k };
}

/* ---------- Zaman çizelgesi ---------- */

type Key = { t: number; d: number };
type Schedule = { dist: (t: number) => number; windows: [number, number][] };

const smoothstep = (x: number) => x * x * (3 - 2 * x);
const sine = (x: number) => (1 - Math.cos(Math.PI * x)) / 2;

/** Klasik: engelde kısa, durakta uzun takılma; aralarda yavaşlayarak ilerleme. */
function classicSchedule(geo: Geo): Schedule {
  const events = [
    ...geo.obstacles.map(({ at }) => ({ at, pause: 0.022, node: -1 })),
    ...geo.nodeAt.map((at, node) => ({ at, pause: node === geo.nodeAt.length - 1 ? 0 : 0.04, node })),
  ].sort((a, b) => a.at - b.at);
  const pauses = events.reduce((sum, e) => sum + e.pause, 0);
  const travel = CLASSIC_END - T0 - pauses;
  const keys: Key[] = [{ t: T0, d: 0 }];
  const windows: [number, number][] = [];
  let t = T0;
  let d = 0;
  for (const e of events) {
    t += (e.at - d) * travel;
    d = e.at;
    keys.push({ t, d });
    const arrive = t;
    if (e.pause) {
      t += e.pause;
      keys.push({ t, d });
    }
    if (e.node >= 0) windows[e.node] = e.node === geo.nodeAt.length - 1 ? [arrive, T_OUT] : [arrive, t];
  }
  const dist = (time: number) => {
    if (time <= keys[0].t) return 0;
    for (let i = 1; i < keys.length; i++) {
      const a = keys[i - 1];
      const b = keys[i];
      if (time <= b.t) return a.d === b.d ? a.d : a.d + (b.d - a.d) * smoothstep((time - a.t) / (b.t - a.t || 1));
    }
    return 1;
  };
  return { dist, windows };
}

/** Doğru yol: tek, pürüzsüz akış; geçilen düğüm yanık kalır. */
function rightSchedule(geo: Geo): Schedule {
  const span = RIGHT_END - T0;
  const dist = (time: number) => (time <= T0 ? 0 : time >= RIGHT_END ? 1 : sine((time - T0) / span));
  const windows = geo.nodeAt.map((at): [number, number] => [T0 + (Math.acos(1 - 2 * at) / Math.PI) * span, T_OUT]);
  return { dist, windows };
}

/* ---------- Hat ---------- */

function Lane({
  rail,
  kind,
  dim,
  lit,
  reduce,
  clock,
}: {
  rail: Rail;
  kind: Kind;
  dim: boolean;
  lit: boolean;
  reduce: boolean;
  clock: MotionValue<number>;
}) {
  const right = kind === "right";
  const [code, ...rest] = rail.label.split(" · ");
  const name = rest.join(" · ");
  const icons = ICONS[kind];
  const stops = [
    ...rail.stops.map((stop, i) => ({ title: stop.title, icon: icons.stops[i] ?? icons.end, end: false })),
    { title: rail.end, icon: icons.end, end: true },
  ];

  const wrapRef = useRef<HTMLDivElement>(null);
  const nodeRefs = useRef<(HTMLSpanElement | null)[]>([]);
  const [geo, setGeo] = useState<Geo | null>(null);
  const [schedule, setSchedule] = useState<Schedule | null>(null);
  const live = useRef<{ geo: Geo; schedule: Schedule } | null>(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const measure = () => {
      const next = buildGeo(wrap, nodeRefs.current.filter((n): n is HTMLSpanElement => !!n), kind);
      if (!next) return;
      const plan = kind === "classic" ? classicSchedule(next) : rightSchedule(next);
      live.current = { geo: next, schedule: plan };
      setGeo(next);
      setSchedule(plan);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    document.fonts?.ready.then(measure).catch(() => {});
    return () => observer.disconnect();
  }, [kind]);

  /* İşaretçi + ışık izi: tek saatten, yalnızca transform / dashoffset yazılır. */
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const trail = useMotionValue(0);
  const markerOpacity = useTransform(clock, [0, 0.005, T0, T_OUT, 1], [0, 0, 1, 1, 0]);
  const TRAIL = 90;

  useMotionValueEvent(clock, "change", (t) => {
    const cur = live.current;
    if (!cur) return;
    const f = cur.schedule.dist(t);
    const p = pointAt(cur.geo, f);
    mx.set(p.x);
    my.set(p.y);
    trail.set(TRAIL - f * cur.geo.total);
  });

  const d = geo ? `M ${geo.pts.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(" L ")}` : "";
  const hidden = geo?.horizontal === false ? "inset(0% 0% 100% 0%)" : "inset(0% 100% 0% 0%)";
  const drawKey = lit ? "cizim-odak" : "cizim";

  return (
    <motion.section
      aria-label={rail.label}
      initial={false}
      animate={{ opacity: dim ? 0.26 : 1 }}
      transition={{ duration: reduce ? 0.1 : 0.45, ease: ease.credit }}
    >
      <h4 className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className={`type-timecode ${right ? "text-brass" : "text-cream-muted"}`}>{code}</span>
        <span className={`font-display text-lg leading-tight font-semibold [font-stretch:87.5%] md:text-xl ${right ? "text-cream" : "text-cream-muted"}`}>
          {name}
        </span>
      </h4>

      <div ref={wrapRef} className="relative mt-6 md:mt-8">
        {geo && (
          <motion.svg
            key={drawKey}
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-0 overflow-visible"
            width={geo.w}
            height={geo.h}
            viewBox={`0 0 ${geo.w} ${geo.h}`}
            initial={reduce ? false : { clipPath: hidden }}
            whileInView={{ clipPath: "inset(0% 0% 0% 0%)" }}
            viewport={{ once: !lit, amount: 0.3 }}
            transition={{ duration: right ? 1.2 : 1.8, ease: right ? ease.credit : "linear" }}
          >
            {right ? (
              <>
                <path d={d} fill="none" stroke={COLOR.brass} strokeOpacity={0.14} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
                <path d={d} fill="none" stroke={COLOR.brass} strokeWidth={1.5} strokeLinecap="round" strokeLinejoin="round" />
                {!reduce && (
                  <motion.path
                    d={d}
                    fill="none"
                    stroke={COLOR.brassLight}
                    strokeWidth={2.5}
                    strokeLinecap="round"
                    strokeDasharray={`${TRAIL} ${geo.total + TRAIL * 2}`}
                    strokeDashoffset={trail}
                    style={{ opacity: markerOpacity }}
                  />
                )}
              </>
            ) : (
              <>
                <path d={d} fill="none" stroke={COLOR.bordo} strokeOpacity={0.1} strokeWidth={7} strokeLinejoin="round" />
                <path d={d} fill="none" stroke={COLOR.ash} strokeOpacity={0.55} strokeWidth={1.25} strokeDasharray="5 7" strokeLinejoin="round" />
                {geo.obstacles.map(({ p }, i) => (
                  <g key={i} transform={`translate(${p.x} ${p.y})`} stroke={COLOR.bordo} strokeWidth={1.5} strokeLinecap="round" opacity={0.85}>
                    <line x1={-4} y1={-4} x2={4} y2={4} />
                    <line x1={4} y1={-4} x2={-4} y2={4} />
                  </g>
                ))}
              </>
            )}

            {!reduce && (
              <motion.g style={{ x: mx, y: my, opacity: markerOpacity }}>
                {right ? (
                  <>
                    <circle r={11} fill={COLOR.brass} fillOpacity={0.2} />
                    <circle r={4.5} fill={COLOR.brassLight} />
                  </>
                ) : (
                  <circle r={4.5} fill={COLOR.bordo} stroke={COLOR.ash} strokeWidth={1} />
                )}
              </motion.g>
            )}
          </motion.svg>
        )}

        <ol className={`relative grid gap-6 md:gap-4 ${right ? "md:grid-cols-4" : "md:grid-cols-5"}`}>
          {stops.map((stop, i) => (
            <motion.li
              key={stop.title}
              className={`relative min-h-11 pl-15 md:min-h-0 md:pl-0 ${right ? "md:pt-16" : "md:pt-[5.5rem]"}`}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.6 }}
              transition={{ duration: 0.5, delay: reduce ? 0 : 0.2 + i * (right ? 0.14 : 0.22), ease: ease.credit }}
            >
              <NodeBadge
                ref={(el) => {
                  nodeRefs.current[i] = el;
                }}
                kind={kind}
                end={stop.end}
                Icon={stop.icon}
                offset={!right && i % 2 === 1}
                glowWindow={reduce ? null : (schedule?.windows[i] ?? null)}
                clock={clock}
              />
              {stop.end ? (
                <p className={`type-timecode pt-2.5 md:pt-0 ${right ? "text-brass" : "text-cream-muted"}`}>
                  {right ? "→ " : "… "}
                  {stop.title}
                </p>
              ) : (
                <>
                  <p className={`type-timecode ${right ? "text-brass" : "text-cream-muted"}`} aria-hidden="true">
                    {String(i + 1).padStart(2, "0")}
                  </p>
                  <p
                    className={`mt-1.5 max-w-[22ch] font-display text-base leading-tight font-semibold [font-stretch:87.5%] md:text-[1.0625rem] ${
                      right ? "text-cream" : "text-cream-muted"
                    }`}
                  >
                    {stop.title}
                  </p>
                </>
              )}
            </motion.li>
          ))}
        </ol>
      </div>
    </motion.section>
  );
}

function NodeBadge({
  ref,
  kind,
  end,
  Icon,
  offset,
  glowWindow: win,
  clock,
}: {
  ref: (el: HTMLSpanElement | null) => void;
  kind: Kind;
  end: boolean;
  Icon: LucideIcon;
  offset: boolean;
  glowWindow: [number, number] | null;
  clock: MotionValue<number>;
}) {
  const right = kind === "right";
  const [a, b] = win ?? [2, 2];
  const glow = useTransform(clock, (t) => (t >= a && t <= b ? 1 : 0));
  const staticGlow = right && end && !win;

  const place = `absolute top-0 ${offset ? "left-4 md:top-6 md:left-0" : "left-0"}`;
  const shape = right
    ? end
      ? "size-11 border border-brass bg-brass text-velvet"
      : "size-10 rotate-45 border border-brass bg-velvet text-brass-light"
    : end
      ? "size-10 rounded-full border border-dashed border-cream-muted/70 bg-wine text-cream-muted"
      : `size-10 border border-cream-muted/45 bg-wine text-cream-muted ${offset ? "-rotate-6" : "rotate-6"}`;

  return (
    <span ref={ref} aria-hidden="true" className={`${place} grid place-items-center ${shape}`}>
      <motion.span
        className={`pointer-events-none absolute -inset-1.5 transition-opacity duration-300 ${right ? "border border-brass-light/70 shadow-[0_0_18px_rgb(245_208_138/0.45)]" : "border border-bordo/80 shadow-[0_0_14px_rgb(184_41_61/0.4)]"} ${
          !right && end ? "rounded-full" : ""
        }`}
        style={{ opacity: staticGlow ? 1 : glow }}
      />
      <Icon className={`size-4 ${right && !end ? "-rotate-45" : ""} ${!right && !end ? (offset ? "rotate-6" : "-rotate-6") : ""}`} strokeWidth={1.75} />
    </span>
  );
}

/* ---------- Özet kartları ---------- */

function SummaryCard({ rail, kind, dim, reduce }: { rail: Rail; kind: Kind; dim: boolean; reduce: boolean }) {
  const right = kind === "right";
  const [code, ...rest] = rail.label.split(" · ");
  const name = rest.join(" · ");
  const icons = ICONS[kind];
  const EndIcon = icons.end;

  return (
    <motion.article
      initial={false}
      animate={{ opacity: dim ? 0.4 : 1 }}
      transition={{ duration: reduce ? 0.1 : 0.45, ease: ease.credit }}
      className={`relative border bg-velvet p-5 md:p-7 ${right ? "border-brass/45" : "border-seam"}`}
    >
      <span
        aria-hidden="true"
        className={`absolute inset-x-0 -top-px h-px ${right ? "bg-brass" : "bg-[repeating-linear-gradient(90deg,var(--color-cream-muted)_0_5px,transparent_5px_12px)] opacity-60"}`}
      />
      <header>
        <p className={`type-timecode ${right ? "text-brass" : "text-cream-muted"}`}>{code}</p>
        <h4 className={`mt-2 font-display text-lg leading-tight font-semibold [font-stretch:87.5%] ${right ? "text-cream" : "text-cream-muted"}`}>
          {name}
        </h4>
      </header>
      <ol className="mt-5 grid gap-4 border-t border-seam pt-5">
        {rail.stops.map((stop, i) => {
          const Icon = icons.stops[i] ?? EndIcon;
          return (
            <li key={stop.title} className="grid grid-cols-[1.75rem_1fr] gap-x-3">
              <Icon aria-hidden="true" className={`mt-0.5 size-4 ${right ? "text-brass" : "text-cream-muted"}`} strokeWidth={1.75} />
              <div>
                <p className={`font-semibold ${right ? "text-cream" : "text-cream/80"}`}>{stop.title}</p>
                <p className="mt-1 text-[0.9375rem] leading-normal text-cream-muted">{stop.text}</p>
              </div>
            </li>
          );
        })}
      </ol>
      <p className={`type-timecode mt-5 flex items-center gap-3 border-t border-seam pt-4 ${right ? "text-brass" : "text-cream-muted"}`}>
        <EndIcon aria-hidden="true" className="size-4" strokeWidth={1.75} />
        {right ? "→ " : "… "}
        {rail.end}
      </p>
    </motion.article>
  );
}
