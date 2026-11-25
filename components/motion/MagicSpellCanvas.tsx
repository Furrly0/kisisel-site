"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

export type Point = { x: number; y: number };

export type MagicSpellHandle = {
  /** Asa ucundan hedefe kavisli toz bulutu fırlatır; çarpma anında çözülür. Noktalar viewport (client) koordinatıdır. */
  cast: (from: Point, to: Point, options?: { duration?: number }) => Promise<void>;
  /** Koşan karakterin ayak altına küçük toz pufu (dir: koşu yönü, -1 | 1). */
  puff: (at: Point, dir: number) => void;
};

type Props = { ref?: Ref<MagicSpellHandle>; className?: string };

/* ---------- Palet: altın-pirinç ağırlıklı, çok hafif bordo ---------- */
const COLORS = {
  gold: [245, 208, 138],
  brass: [201, 164, 108],
  bordo: [184, 41, 61],
  cream: [243, 236, 230],
  dust: [166, 150, 154],
} as const;
type Tone = keyof typeof COLORS;

const Kind = { Cloud: 0, Mote: 1, Star: 2, Dust: 3 } as const;
type Kind = (typeof Kind)[keyof typeof Kind];

type Particle = {
  kind: Kind;
  tone: Tone;
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Saniye başına hız çarpanı (0–1): sis yavaşlar, toz süzülür. */
  drag: number;
  gravity: number;
  size: number;
  grow: number;
  alpha: number;
  age: number;
  life: number;
  spin: number;
  rot: number;
  twinkle: number;
  phase: number;
};

type Spell = {
  p0: Point;
  p1: Point;
  p2: Point;
  start: number;
  duration: number;
  budget: number;
  emitted: number;
  last: Point;
  resolve: () => void;
};

type Engine = { particles: Particle[]; spells: Spell[]; kick: () => void };

const MAX_PARTICLES = 520;
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T,>(items: readonly T[]) => items[(Math.random() * items.length) | 0];

/** Yumuşak radyal sprite: her karede gradient üretmek yerine bir kez çizilip ölçeklenir. */
function makeSprite(tone: Tone, core: number) {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const [r, g, b] = COLORS[tone];
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, `rgba(${r},${g},${b},1)`);
  gradient.addColorStop(core, `rgba(${r},${g},${b},0.5)`);
  gradient.addColorStop(0.72, `rgba(${r},${g},${b},0.12)`);
  gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** 4 köşeli çizgi film yıldızı (içe kavisli). */
function drawStar(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.moveTo(0, -s);
  ctx.quadraticCurveTo(s * 0.12, -s * 0.12, s, 0);
  ctx.quadraticCurveTo(s * 0.12, s * 0.12, 0, s);
  ctx.quadraticCurveTo(-s * 0.12, s * 0.12, -s, 0);
  ctx.quadraticCurveTo(-s * 0.12, -s * 0.12, 0, -s);
  ctx.fill();
  ctx.restore();
}

function bezier(s: Spell, t: number): Point {
  const u = 1 - t;
  return {
    x: u * u * s.p0.x + 2 * u * t * s.p1.x + t * t * s.p2.x,
    y: u * u * s.p0.y + 2 * u * t * s.p1.y + t * t * s.p2.y,
  };
}

/**
 * Ortak sihir toz bulutu motoru (Canvas 2D, 60fps, "lighter" karışım, devicePixelRatio destekli).
 * Düz çizgi/lazer yok: hafif kavisli Bézier yolda ilerleyen kabarık altın sis kümeleri, arkasından savrulan
 * 60–80 parıltılı zerre + 4 köşeli yıldızlar, çarpmada yumuşak toz patlaması ve birkaç saniye süzülen tozlar.
 * Döngü yalnızca ekranda parçacık varken çalışır. Reduced-motion: hiçbir şey çizilmez, cast hemen çözülür.
 */
export function MagicSpellCanvas({ ref, className }: Props) {
  const reduce = useReducedMotion() ?? false;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engine = useRef<Engine | null>(null);
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    let width = 0;
    let height = 0;
    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);

    const sprites = {
      gold: makeSprite("gold", 0.28),
      brass: makeSprite("brass", 0.32),
      bordo: makeSprite("bordo", 0.3),
      cream: makeSprite("cream", 0.18),
      dust: makeSprite("dust", 0.4),
    } satisfies Record<Tone, HTMLCanvasElement>;

    const state: Engine & { frame: number; last: number; tick: (now: number) => void } = {
      particles: [],
      spells: [],
      frame: 0,
      last: 0,
      tick: () => {},
      kick: () => {},
    };

    const add = (p: Partial<Particle> & Pick<Particle, "kind" | "x" | "y" | "life">) => {
      if (state.particles.length >= MAX_PARTICLES) state.particles.shift();
      state.particles.push({
        tone: "gold",
        vx: 0,
        vy: 0,
        drag: 0.5,
        gravity: 0,
        size: 2,
        grow: 0,
        alpha: 1,
        age: 0,
        spin: 0,
        rot: Math.random() * Math.PI,
        twinkle: rand(6, 14),
        phase: Math.random() * 6.28,
        ...p,
      });
    };

    /** Bulut kümesi: üst üste binen 2–3 sis topu "lighter" ile kabarık bir puf olur. */
    const cloud = (x: number, y: number, scale: number, vx: number, vy: number) => {
      const n = 2 + ((Math.random() * 2) | 0);
      for (let i = 0; i < n; i++) {
        add({
          kind: Kind.Cloud,
          tone: Math.random() < 0.07 ? "bordo" : Math.random() < 0.55 ? "brass" : "gold",
          x: x + rand(-9, 9) * scale,
          y: y + rand(-9, 9) * scale,
          vx: vx + rand(-18, 18),
          vy: vy + rand(-18, 14) - 10,
          drag: 0.08,
          size: rand(11, 21) * scale,
          grow: rand(0.6, 1.3),
          alpha: rand(0.13, 0.24),
          life: rand(0.55, 1.05),
        });
      }
    };

    const spark = (x: number, y: number, vx: number, vy: number, star: boolean, life: number) => {
      add({
        kind: star ? Kind.Star : Kind.Mote,
        tone: star ? "cream" : pick(["gold", "gold", "cream", "brass"] as const),
        x,
        y,
        vx,
        vy,
        drag: star ? 0.35 : 0.22,
        gravity: star ? 14 : 22,
        size: star ? rand(4.5, 8.5) : rand(0.9, 2.3),
        alpha: rand(0.75, 1),
        spin: star ? rand(-2.4, 2.4) : 0,
        life,
      });
    };

    const impact = (at: Point) => {
      // Yumuşak altın parlama + dışa açılan sis halkası
      add({ kind: Kind.Cloud, tone: "gold", x: at.x, y: at.y, size: 26, grow: 2.4, alpha: 0.42, drag: 1, life: 0.55 });
      add({ kind: Kind.Cloud, tone: "cream", x: at.x, y: at.y, size: 10, grow: 2.2, alpha: 0.35, drag: 1, life: 0.32 });
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2 + rand(-0.2, 0.2);
        const v = rand(70, 170);
        cloud(at.x, at.y, rand(0.8, 1.25), Math.cos(a) * v, Math.sin(a) * v * 0.8);
      }
      // Toz patlaması
      for (let i = 0; i < 44; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = rand(80, 300);
        spark(at.x, at.y, Math.cos(a) * v, Math.sin(a) * v * 0.85 - 30, i % 7 === 0, rand(0.7, 1.5));
      }
      // Havada birkaç saniye süzülen sihir tozları
      for (let i = 0; i < 30; i++) {
        const a = Math.random() * Math.PI * 2;
        const d = rand(10, 90);
        add({
          kind: i % 6 === 0 ? Kind.Star : Kind.Mote,
          tone: i % 6 === 0 ? "gold" : pick(["gold", "cream", "brass"] as const),
          x: at.x + Math.cos(a) * d,
          y: at.y + Math.sin(a) * d * 0.7,
          vx: rand(-16, 16),
          vy: rand(-26, -6),
          drag: 0.6,
          gravity: -2,
          size: i % 6 === 0 ? rand(3, 5.5) : rand(0.8, 1.8),
          alpha: rand(0.55, 0.95),
          spin: rand(-1, 1),
          twinkle: rand(3, 8),
          life: rand(2.2, 4),
        });
      }
    };

    const stepSpell = (s: Spell, now: number) => {
      const raw = Math.min(1, (now - s.start) / s.duration);
      // Fırlatma hissi: hızlı çıkış, hedefe yaklaşırken hafif yavaşlama
      const t = 1 - Math.pow(1 - raw, 1.7);
      const pos = bezier(s, t);
      const dx = pos.x - s.last.x;
      const dy = pos.y - s.last.y;
      const dist = Math.hypot(dx, dy);
      const tx = dist > 0.01 ? dx / dist : 0;
      const ty = dist > 0.01 ? dy / dist : 0;

      // Bulutun gövdesi: her karede baş noktada kabarık küme, yol boyunca ara pufu
      const steps = Math.max(1, Math.ceil(dist / 7));
      for (let i = 1; i <= steps; i++) {
        const k = i / steps;
        cloud(s.last.x + dx * k, s.last.y + dy * k, 1 - raw * 0.25, -tx * 30, -ty * 30);
      }
      // Arkasından savrulan parıltılar ve yıldızlar
      const due = Math.floor(s.budget * raw);
      for (; s.emitted < due; s.emitted++) {
        const side = Math.random() < 0.5 ? -1 : 1;
        const back = rand(30, 110);
        const lateral = rand(20, 85) * side;
        spark(
          pos.x + rand(-8, 8),
          pos.y + rand(-8, 8),
          -tx * back - ty * lateral,
          -ty * back + tx * lateral - rand(5, 30),
          s.emitted % 7 === 3,
          rand(0.6, 1.5),
        );
      }
      s.last = pos;
      if (raw >= 1) {
        impact(s.p2);
        s.resolve();
        return false;
      }
      return true;
    };

    const draw = () => {
      ctx.clearRect(0, 0, width, height);
      ctx.globalCompositeOperation = "lighter";
      for (const p of state.particles) {
        const k = p.age / p.life;
        const fadeIn = Math.min(1, p.age / 0.06);
        const fadeOut = Math.pow(1 - k, p.kind === Kind.Cloud ? 1.6 : 1.1);
        if (p.kind === Kind.Cloud || p.kind === Kind.Dust) {
          const r = p.size * (1 + p.grow * k);
          ctx.globalAlpha = p.alpha * fadeIn * fadeOut;
          ctx.drawImage(sprites[p.tone], p.x - r, p.y - r, r * 2, r * 2);
        } else {
          const tw = 0.55 + 0.45 * Math.sin(p.phase + p.age * p.twinkle);
          const a = p.alpha * fadeIn * fadeOut * tw;
          const halo = p.kind === Kind.Star ? p.size * 2.1 : p.size * 3.4;
          ctx.globalAlpha = a * 0.55;
          ctx.drawImage(sprites[p.tone === "cream" ? "gold" : p.tone], p.x - halo, p.y - halo, halo * 2, halo * 2);
          ctx.globalAlpha = a;
          if (p.kind === Kind.Star) {
            const [r, g, b] = COLORS[p.tone];
            ctx.fillStyle = `rgb(${r},${g},${b})`;
            drawStar(ctx, p.x, p.y, p.size * (0.75 + 0.25 * tw), p.rot);
          } else {
            const c = p.size * 1.1;
            ctx.drawImage(sprites.cream, p.x - c, p.y - c, c * 2, c * 2);
          }
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
    };

    state.tick = (now: number) => {
      const dt = Math.min(0.05, state.last ? (now - state.last) / 1000 : 1 / 60);
      state.last = now;
      state.spells = state.spells.filter((s) => stepSpell(s, now));

      const alive: Particle[] = [];
      for (const p of state.particles) {
        p.age += dt;
        if (p.age >= p.life) continue;
        const damp = Math.pow(p.drag, dt);
        p.vx *= damp;
        p.vy = p.vy * damp + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        alive.push(p);
      }
      state.particles = alive;
      draw();

      if (state.particles.length || state.spells.length) {
        state.frame = requestAnimationFrame(state.tick);
      } else {
        state.frame = 0;
        state.last = 0;
        ctx.clearRect(0, 0, width, height);
      }
    };
    state.kick = () => {
      if (!state.frame) state.frame = requestAnimationFrame(state.tick);
    };

    engine.current = state;
    return () => {
      observer.disconnect();
      cancelAnimationFrame(state.frame);
      state.spells.forEach((s) => s.resolve());
      state.spells = [];
      state.particles = [];
      engine.current = null;
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      cast(from, to, options) {
        const state = engine.current;
        const canvas = canvasRef.current;
        if (!state || !canvas || reduceRef.current) return Promise.resolve();
        const rect = canvas.getBoundingClientRect();
        const p0 = { x: from.x - rect.left, y: from.y - rect.top };
        const p2 = { x: to.x - rect.left, y: to.y - rect.top };
        const dx = p2.x - p0.x;
        const dy = p2.y - p0.y;
        const len = Math.hypot(dx, dy) || 1;
        // Hafif kavis: yolun ortasından yukarı doğru dik sapma
        const bend = Math.min(140, len * 0.22) * (dx >= 0 ? -1 : 1);
        const p1 = { x: (p0.x + p2.x) / 2 + (-dy / len) * bend, y: (p0.y + p2.y) / 2 + (dx / len) * bend - len * 0.06 };
        const duration = options?.duration ?? Math.min(1100, Math.max(560, 380 + len * 0.55));
        return new Promise<void>((resolve) => {
          state.spells.push({
            p0,
            p1,
            p2,
            start: performance.now(),
            duration,
            budget: 60 + ((Math.random() * 21) | 0),
            emitted: 0,
            last: p0,
            resolve,
          });
          // Asa ucunda kısa bir altın puf
          for (let i = 0; i < 3; i++) {
            state.particles.push({
              kind: Kind.Cloud,
              tone: "gold",
              x: p0.x,
              y: p0.y,
              vx: rand(-20, 20),
              vy: rand(-20, 0),
              drag: 0.1,
              gravity: 0,
              size: rand(8, 14),
              grow: 1.4,
              alpha: 0.3,
              age: 0,
              life: 0.45,
              spin: 0,
              rot: 0,
              twinkle: 0,
              phase: 0,
            });
          }
          state.kick();
        });
      },
      puff(at, dir) {
        const state = engine.current;
        const canvas = canvasRef.current;
        if (!state || !canvas || reduceRef.current) return;
        const rect = canvas.getBoundingClientRect();
        const x = at.x - rect.left;
        const y = at.y - rect.top;
        for (let i = 0; i < 3; i++) {
          if (state.particles.length >= MAX_PARTICLES) break;
          state.particles.push({
            kind: Kind.Dust,
            tone: "dust",
            x: x + rand(-4, 4),
            y: y - rand(0, 3),
            vx: -dir * rand(18, 46),
            vy: rand(-22, -6),
            drag: 0.08,
            gravity: 0,
            size: rand(3, 6),
            grow: rand(1, 1.8),
            alpha: rand(0.08, 0.14),
            age: 0,
            life: rand(0.35, 0.6),
            spin: 0,
            rot: 0,
            twinkle: 0,
            phase: 0,
          });
        }
        state.kick();
      },
    }),
    [],
  );

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none ${className ?? ""}`} />;
}
