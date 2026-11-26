"use client";

import { useEffect, useImperativeHandle, useRef, type Ref } from "react";

/** Güç toplama durumu: asa ucu (viewport px), ilerleme 0–1, ready = bırakılabilir. */
export type Charge = { x: number; y: number; progress: number; ready: boolean };

export type WandCanvasHandle = {
  /** Asa ucunun arkasından dökülen altın-pirinç parıltılar. speed: px/kare. */
  trail: (x: number, y: number, speed: number) => void;
  /** Her karede okunacak şarj kaynağı (null = şarj yok). */
  setChargeSource: (source: () => Charge | null) => void;
  /** Büyü şok dalgası: genişleyen halkalar + kıvılcım patlaması. */
  shockwave: (x: number, y: number, power?: number) => void;
  /** Yetersiz güç: enerji sönüp dökülür. */
  fizzle: (x: number, y: number) => void;
};

type Props = { ref?: Ref<WandCanvasHandle>; reduce: boolean; className?: string };

const COLORS = {
  gold: [245, 208, 138],
  brass: [201, 164, 108],
  bordo: [184, 41, 61],
  cream: [255, 243, 214],
} as const;
type Tone = keyof typeof COLORS;

const Kind = { Mote: 0, Star: 1, Ring: 2, Inward: 3, Flash: 4 } as const;
type Kind = (typeof Kind)[keyof typeof Kind];

type P = {
  kind: Kind;
  tone: Tone;
  x: number;
  y: number;
  vx: number;
  vy: number;
  drag: number;
  gravity: number;
  size: number;
  age: number;
  life: number;
  delay: number;
  rot: number;
  spin: number;
  phase: number;
};

const MAX = 700;
const RING_R = 44;
const rand = (min: number, max: number) => min + Math.random() * (max - min);

function sprite(tone: Tone) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const [r, g, b] = COLORS[tone];
  const gradient = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
  gradient.addColorStop(0, `rgba(${r},${g},${b},1)`);
  gradient.addColorStop(0.3, `rgba(${r},${g},${b},0.5)`);
  gradient.addColorStop(0.7, `rgba(${r},${g},${b},0.1)`);
  gradient.addColorStop(1, `rgba(${r},${g},${b},0)`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);
  return canvas;
}

function star(ctx: CanvasRenderingContext2D, x: number, y: number, s: number, rot: number) {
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

/**
 * Asa efektleri motoru (Canvas 2D, 60fps, devicePixelRatio destekli). Döngü yalnızca parçacık ya da şarj varken döner.
 * - İz: imleç ucundan süzülerek dökülen altın-pirinç zerreler ve ara sıra 4 köşeli yıldız
 * - Şarj: büyüyen, dönen altın-bordo enerji küresi, içine çekilen parçacıklar, dairesel şarj halkası, gerilim titreşimi
 * - Şok dalgası: genişleyen altın/bordo halkalar, parlama ve kıvılcım patlaması
 * Reduced-motion: iz ve patlama yok; şarjda yalnızca sade halka ve sabit küre.
 */
export function WandCanvas({ ref, reduce, className }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reduceRef = useRef(reduce);
  reduceRef.current = reduce;
  const api = useRef<WandCanvasHandle | null>(null);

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

    const sprites = { gold: sprite("gold"), brass: sprite("brass"), bordo: sprite("bordo"), cream: sprite("cream") };
    let particles: P[] = [];
    let source: () => Charge | null = () => null;
    let chargeAge = 0;
    let frame = 0;
    let last = 0;

    const add = (p: Partial<P> & Pick<P, "kind" | "x" | "y" | "life">) => {
      if (particles.length >= MAX) particles.shift();
      particles.push({
        tone: "gold",
        vx: 0,
        vy: 0,
        drag: 0.4,
        gravity: 0,
        size: 1.5,
        age: 0,
        delay: 0,
        rot: Math.random() * Math.PI,
        spin: 0,
        phase: Math.random() * 6.28,
        ...p,
      });
    };

    const drawCharge = (c: Charge, now: number, dt: number) => {
      const r = reduceRef.current;
      chargeAge += dt;
      const appear = Math.min(1, chargeAge / 0.18);
      const p = c.progress;
      const shake = r ? 0 : p * 1.8;
      const x = c.x + rand(-shake, shake);
      const y = c.y + rand(-shake, shake);
      const radius = 5 + 24 * Math.pow(p, 0.8);

      // İçine çekilen parçacıklar
      if (!r) {
        const spawn = 1 + Math.round(p * 3);
        for (let i = 0; i < spawn; i++) {
          const a = Math.random() * Math.PI * 2;
          const d = rand(60, 130);
          add({
            kind: Kind.Inward,
            tone: Math.random() < 0.22 ? "bordo" : Math.random() < 0.5 ? "brass" : "gold",
            x: c.x + Math.cos(a) * d,
            y: c.y + Math.sin(a) * d,
            size: rand(0.9, 2.2),
            life: 1.2,
            drag: 1,
          });
        }
      }

      // Küre: bordo hale + altın gövde + krem çekirdek
      ctx.globalCompositeOperation = "lighter";
      const halo = radius * (2.6 + 0.25 * Math.sin(now / 90));
      ctx.globalAlpha = 0.4 * appear;
      ctx.drawImage(sprites.bordo, x - halo, y - halo, halo * 2, halo * 2);
      ctx.globalAlpha = 0.85 * appear;
      ctx.drawImage(sprites.gold, x - radius * 2, y - radius * 2, radius * 4, radius * 4);
      ctx.globalAlpha = appear;
      ctx.drawImage(sprites.cream, x - radius * 0.8, y - radius * 0.8, radius * 1.6, radius * 1.6);

      // Dönen enerji kolları
      if (!r) {
        const turn = (now / 1000) * (3 + p * 7);
        ctx.lineCap = "round";
        for (let i = 0; i < 3; i++) {
          const a = turn + (i * Math.PI * 2) / 3;
          ctx.strokeStyle = i === 1 ? "rgba(184,41,61,0.9)" : "rgba(245,208,138,0.9)";
          ctx.lineWidth = 1.2 + p * 1.2;
          ctx.globalAlpha = 0.75 * appear;
          ctx.beginPath();
          ctx.arc(x, y, radius * 1.25, a, a + 0.9 + p * 0.6);
          ctx.stroke();
        }
      }

      // Şarj halkası (%0 → %100)
      ctx.globalCompositeOperation = "source-over";
      ctx.globalAlpha = appear;
      ctx.lineWidth = 2;
      ctx.strokeStyle = "rgba(45,32,36,0.95)";
      ctx.beginPath();
      ctx.arc(c.x, c.y, RING_R, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = c.ready ? "#F5D08A" : "#C9A46C";
      ctx.lineWidth = c.ready ? 2.5 : 2;
      ctx.beginPath();
      ctx.arc(c.x, c.y, RING_R, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
      ctx.stroke();
      // Bırakılabilir eşiği (900ms) için küçük pirinç çentik
      ctx.strokeStyle = "#B8293D";
      ctx.lineWidth = 2;
      const notch = -Math.PI / 2 + Math.PI * 2 * (900 / 1100);
      ctx.beginPath();
      ctx.moveTo(c.x + Math.cos(notch) * (RING_R - 4), c.y + Math.sin(notch) * (RING_R - 4));
      ctx.lineTo(c.x + Math.cos(notch) * (RING_R + 4), c.y + Math.sin(notch) * (RING_R + 4));
      ctx.stroke();
      if (c.ready && !r) {
        ctx.globalAlpha = 0.35 + 0.35 * Math.sin(now / 70);
        ctx.strokeStyle = "#F5D08A";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(c.x, c.y, RING_R + 7, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
    };

    const tick = (now: number) => {
      const dt = Math.min(0.05, last ? (now - last) / 1000 : 1 / 60);
      last = now;
      ctx.clearRect(0, 0, width, height);
      const charge = source();
      if (!charge) chargeAge = 0;

      const alive: P[] = [];
      for (const p of particles) {
        if (p.delay > 0) {
          p.delay -= dt;
          alive.push(p);
          continue;
        }
        p.age += dt;
        if (p.age >= p.life) continue;
        if (p.kind === Kind.Inward) {
          if (!charge) continue;
          const dx = charge.x - p.x;
          const dy = charge.y - p.y;
          const d = Math.hypot(dx, dy);
          if (d < 7) continue;
          // Spiral çekim: merkeze doğru + teğetsel dönüş
          const pull = 5 + 6 * charge.progress;
          p.vx = dx * pull - dy * 2.2;
          p.vy = dy * pull + dx * 2.2;
        } else {
          const damp = Math.pow(p.drag, dt);
          p.vx *= damp;
          p.vy = p.vy * damp + p.gravity * dt;
        }
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.spin * dt;
        alive.push(p);
      }
      particles = alive;

      ctx.globalCompositeOperation = "lighter";
      for (const p of particles) {
        if (p.delay > 0) continue;
        const k = p.age / p.life;
        const fade = Math.min(1, p.age / 0.05) * Math.pow(1 - k, 1.2);
        if (p.kind === Kind.Ring) {
          const radius = p.size * (1 - Math.pow(1 - k, 3));
          const [r, g, b] = COLORS[p.tone];
          ctx.globalAlpha = fade;
          ctx.strokeStyle = `rgb(${r},${g},${b})`;
          ctx.lineWidth = Math.max(0.5, 7 * (1 - k));
          ctx.beginPath();
          ctx.arc(p.x, p.y, radius, 0, Math.PI * 2);
          ctx.stroke();
          continue;
        }
        if (p.kind === Kind.Flash) {
          const radius = p.size * (0.6 + k);
          ctx.globalAlpha = fade * 0.8;
          ctx.drawImage(sprites[p.tone], p.x - radius, p.y - radius, radius * 2, radius * 2);
          continue;
        }
        const tw = 0.6 + 0.4 * Math.sin(p.phase + p.age * 11);
        const a = fade * tw;
        const halo = p.size * (p.kind === Kind.Star ? 2.2 : 3.6);
        ctx.globalAlpha = a * 0.55;
        ctx.drawImage(sprites[p.tone], p.x - halo, p.y - halo, halo * 2, halo * 2);
        ctx.globalAlpha = a;
        if (p.kind === Kind.Star) {
          ctx.fillStyle = "rgb(255,243,214)";
          star(ctx, p.x, p.y, p.size, p.rot);
        } else {
          const c = p.size * 1.1;
          ctx.drawImage(sprites.cream, p.x - c, p.y - c, c * 2, c * 2);
        }
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      if (charge) drawCharge(charge, now, dt);

      if (particles.length || charge) {
        frame = requestAnimationFrame(tick);
      } else {
        frame = 0;
        last = 0;
        ctx.clearRect(0, 0, width, height);
      }
    };
    const kick = () => {
      if (!frame) frame = requestAnimationFrame(tick);
    };

    const burst = (x: number, y: number, count: number, speed: number, power: number) => {
      for (let i = 0; i < count; i++) {
        const a = Math.random() * Math.PI * 2;
        const v = rand(speed * 0.3, speed) * power;
        add({
          kind: i % 8 === 0 ? Kind.Star : Kind.Mote,
          tone: i % 5 === 0 ? "bordo" : i % 2 ? "gold" : "brass",
          x,
          y,
          vx: Math.cos(a) * v,
          vy: Math.sin(a) * v,
          drag: 0.18,
          gravity: 30,
          size: i % 8 === 0 ? rand(4, 8) : rand(1, 2.6),
          spin: rand(-3, 3),
          life: rand(0.8, 1.8),
        });
      }
    };

    api.current = {
      trail(x, y, speed) {
        if (reduceRef.current) return;
        const n = Math.min(4, 1 + Math.floor(speed / 14));
        for (let i = 0; i < n; i++) {
          const isStar = Math.random() < 0.09;
          add({
            kind: isStar ? Kind.Star : Kind.Mote,
            tone: Math.random() < 0.55 ? "gold" : "brass",
            x: x + rand(-2.5, 2.5),
            y: y + rand(-2.5, 2.5),
            vx: rand(-14, 14),
            vy: rand(6, 34),
            drag: 0.35,
            gravity: 26,
            size: isStar ? rand(2.6, 4.6) : rand(0.7, 1.9),
            spin: isStar ? rand(-2, 2) : 0,
            life: rand(0.6, 1.25),
          });
        }
        kick();
      },
      setChargeSource(next) {
        source = next;
        kick();
      },
      shockwave(x, y, power = 1) {
        if (reduceRef.current) return;
        add({ kind: Kind.Flash, tone: "gold", x, y, size: 140 * power, life: 0.45 });
        add({ kind: Kind.Flash, tone: "cream", x, y, size: 50 * power, life: 0.3 });
        add({ kind: Kind.Ring, tone: "gold", x, y, size: 520 * power, life: 0.95 });
        add({ kind: Kind.Ring, tone: "bordo", x, y, size: 420 * power, life: 1.05, delay: 0.08 });
        add({ kind: Kind.Ring, tone: "brass", x, y, size: 680 * power, life: 1.25, delay: 0.16 });
        burst(x, y, 90, 520, power);
        kick();
      },
      fizzle(x, y) {
        if (reduceRef.current) return;
        burst(x, y, 16, 90, 1);
        kick();
      },
    };

    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      particles = [];
      api.current = null;
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      trail: (x, y, speed) => api.current?.trail(x, y, speed),
      setChargeSource: (next) => api.current?.setChargeSource(next),
      shockwave: (x, y, power) => api.current?.shockwave(x, y, power),
      fizzle: (x, y) => api.current?.fizzle(x, y),
    }),
    [],
  );

  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none ${className ?? ""}`} />;
}
