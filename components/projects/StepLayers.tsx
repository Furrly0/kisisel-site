"use client";

import { motion } from "framer-motion";
import Image from "next/image";
import { useId } from "react";
import type { StageStep } from "@/lib/project-steps";
import { ease } from "@/lib/motion";

export type { StageStep };

/** Bir kartın aşama durumu: step = görünen, prev = altında kalan, wave = büyü sayacı (dalga yeniden oynar). */
export type StepState = { step: number; prev: number; wave: number };

export const initialStep = (): StepState => ({ step: 0, prev: 0, wave: 0 });

/** Döngüsel sonraki aşama: son aşamadan sonra başa döner. Hiçbir zaman önce 0'a sıfırlamaz. */
export const nextStep = (step: number, total: number) => (step + 1) % total;

/** Aşama adları (büyük harf, yerelleştirilmiş): 2 aşamada Öncesi/Sonrası, 3 aşamada Giriş/Gelişme/Sonuç. */
export type StepNames = { steps2: string[]; steps3: string[]; slotPhases2: string[]; slotPhases3: string[] };

export const stepName = (names: StepNames, total: number, index: number) =>
  (total === 3 ? names.steps3 : names.steps2)[index] ?? "";

/** Etiket: 3 aşamada "GELİŞME · 2/3", 2 aşamada "SONRASI". */
export const stepBadge = (names: StepNames, total: number, index: number) =>
  total === 3 ? `${stepName(names, total, index)} · ${index + 1}/${total}` : stepName(names, total, index);

const fill = (text: string, values: Record<string, string>) =>
  Object.entries(values).reduce((out, [key, value]) => out.replace(`{${key}}`, value), text);

/* ---------------------------------------------------------------- */

type LayersProps = {
  id: string;
  steps: StageStep[];
  state: StepState;
  names: StepNames;
  reduce: boolean;
  sizes: string;
  contain?: boolean;
};

/**
 * Aşama katmanları. Önceki aşama altta durur, yeni aşama üstte dairesel dalgayla (clip-path) açılır;
 * yön fark etmez (Sonuç → Giriş de aynı dalgayla). Reduced-motion: kısa opaklık geçişi.
 * Tüm aşamalar DOM'da kalır ki görseller önceden yüklensin.
 */
export function StepLayers({ id, steps, state, names, reduce, sizes, contain }: LayersProps) {
  const { step, prev, wave } = state;
  const total = steps.length;

  return (
    <>
      {steps.map((item, index) => {
        const art = (
          <StepArt id={id} item={item} index={index} total={total} names={names} sizes={sizes} contain={contain} />
        );
        if (index === step) {
          return wave === 0 ? (
            <div key={index} className="absolute inset-0 z-10">
              {art}
            </div>
          ) : (
            <motion.div
              key={`${index}-${wave}`}
              className="absolute inset-0 z-10"
              initial={reduce ? { opacity: 0 } : { clipPath: "circle(0% at 50% 50%)" }}
              animate={reduce ? { opacity: 1 } : { clipPath: "circle(75% at 50% 50%)" }}
              transition={{ duration: reduce ? 0.2 : 0.95, ease: ease.cut }}
              style={{ willChange: reduce ? "opacity" : "clip-path" }}
            >
              {art}
            </motion.div>
          );
        }
        return (
          <div key={index} aria-hidden="true" className={`absolute inset-0 ${index === prev ? "" : "invisible"}`}>
            {art}
          </div>
        );
      })}
    </>
  );
}

function StepArt({
  id,
  item,
  index,
  total,
  names,
  sizes,
  contain,
}: {
  id: string;
  item: StageStep;
  index: number;
  total: number;
  names: StepNames;
  sizes: string;
  contain?: boolean;
}) {
  const label = stepName(names, total, index);
  if (!item.src) {
    const phases = total === 3 ? names.slotPhases3 : names.slotPhases2;
    return <SlotArt id={id} level={total > 1 ? index / (total - 1) : 1} label={phases[index] ?? ""} alt={`${item.alt} (${label})`} />;
  }
  const look =
    item.look === "sketch"
      ? "brightness-[1.06] contrast-[1.4] grayscale sepia-[0.12]"
      : item.look === "mid"
        ? "grayscale-[0.55] sepia-[0.25] contrast-[1.12]"
        : "";
  return (
    <>
      <Image
        src={item.src}
        alt={`${item.alt} (${label})`}
        fill
        sizes={sizes}
        className={`${contain ? "object-contain" : "object-cover"} ${look}`}
      />
      {item.look === "sketch" && (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-[repeating-linear-gradient(115deg,rgb(13_10_11/0.22)_0_1px,transparent_1px_4px)] mix-blend-multiply"
        />
      )}
    </>
  );
}

/**
 * Görsel henüz yokken: projeye özgü çizgi eskiz. level 0 = kesik çizgili ESKİZ, 0.5 = soldan yarısı boyanmış
 * ARA AŞAMA (fırça sınırında pirinç çizgi), 1 = dolgulu FİNAL. Sahte fotoğraf yok.
 */
export function SlotArt({ id, level, label, alt }: { id: string; level: number; label: string; alt: string }) {
  const clip = useId();
  const sketch = level === 0;
  const line = sketch ? "#A6969A" : "#C9A46C";
  const dash = sketch ? "4 5" : undefined;
  const edge = 400 * level;

  const shapes = (filled: boolean) => {
    const a = filled ? "#B8293D" : "none";
    const b = filled ? "#C9A46C" : "none";
    const c = filled ? "#2D2024" : "none";
    return id === "image-stack" ? (
      <>
        <rect x="112" y="86" width="168" height="118" fill={c} opacity={filled ? 0.9 : 1} />
        <rect x="124" y="98" width="168" height="118" fill={c} />
        <rect x="136" y="110" width="168" height="118" fill={a} fillOpacity={filled ? 0.85 : 0} />
        <path d="M150 200 L200 150 L232 182 L256 160 L290 200 Z" fill={b} fillOpacity={filled ? 0.9 : 0} />
      </>
    ) : id === "smart-object" ? (
      <>
        <rect x="96" y="62" width="208" height="140" fill={c} />
        <rect x="110" y="76" width="180" height="112" fill={a} fillOpacity={filled ? 0.85 : 0} />
        <path d="M70 202 H330 L314 222 H86 Z" fill={b} fillOpacity={filled ? 0.9 : 0} />
        <circle cx="200" cy="132" r="22" fill={b} fillOpacity={filled ? 0.95 : 0} />
      </>
    ) : id === "urun-tanitimi" ? (
      <>
        <rect x="168" y="70" width="64" height="150" fill={a} fillOpacity={filled ? 0.85 : 0} />
        <rect x="182" y="48" width="36" height="24" fill={b} fillOpacity={filled ? 0.9 : 0} />
        <ellipse cx="200" cy="236" rx="110" ry="14" fill={c} />
      </>
    ) : id === "karakalem-renklendirme" ? (
      <>
        <circle cx="200" cy="120" r="54" fill={b} fillOpacity={filled ? 0.85 : 0} />
        <path d="M110 260 C120 190 280 190 290 260 Z" fill={a} fillOpacity={filled ? 0.85 : 0} />
      </>
    ) : id === "web-arayuzu" ? (
      <>
        <rect x="70" y="50" width="260" height="200" fill={c} />
        <rect x="70" y="50" width="260" height="22" fill={a} fillOpacity={filled ? 0.85 : 0} />
        <rect x="90" y="96" width="120" height="16" fill={b} fillOpacity={filled ? 0.9 : 0} />
        <rect x="90" y="196" width="70" height="26" fill={a} fillOpacity={filled ? 0.85 : 0} />
        <rect x="230" y="96" width="80" height="126" fill={b} fillOpacity={filled ? 0.35 : 0} />
      </>
    ) : (
      <>
        <circle cx="267" cy="100" r="34" fill={b} fillOpacity={filled ? 0.95 : 0} />
        <path d="M0 230 L120 150 L190 200 L260 160 L400 240 V300 H0 Z" fill={a} fillOpacity={filled ? 0.85 : 0} />
      </>
    );
  };

  return (
    <div
      role="img"
      aria-label={alt}
      className={`relative size-full ${
        level === 1 ? "bg-wine" : "bg-velvet bg-[repeating-linear-gradient(135deg,var(--color-seam)_0_1px,transparent_1px_12px)]"
      }`}
    >
      <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 size-full" aria-hidden="true">
        <defs>
          <clipPath id={clip}>
            <rect x="0" y="0" width={edge} height="300" />
          </clipPath>
        </defs>
        {/* Üçte bir kılavuz çizgileri */}
        <g stroke="#2D2024" strokeWidth="1">
          <line x1="133" y1="0" x2="133" y2="300" />
          <line x1="267" y1="0" x2="267" y2="300" />
          <line x1="0" y1="100" x2="400" y2="100" />
          <line x1="0" y1="200" x2="400" y2="200" />
        </g>
        {level < 1 && (
          <g stroke={line} strokeWidth="1.5" strokeDasharray={dash ?? "4 5"} strokeLinejoin="round" fill="none">
            {shapes(false)}
          </g>
        )}
        {level > 0 && (
          <g clipPath={`url(#${clip})`}>
            {level < 1 && <rect x="0" y="0" width={edge} height="300" fill="#171113" />}
            <g stroke={line} strokeWidth="1.5" strokeLinejoin="round">
              {shapes(true)}
            </g>
          </g>
        )}
        {level > 0 && level < 1 && <line x1={edge} y1="0" x2={edge} y2="300" stroke="#C9A46C" strokeWidth="1.5" />}
      </svg>
      <span className="type-timecode absolute right-3 bottom-3 bg-velvet/85 px-2 py-1 text-cream">{label}</span>
    </div>
  );
}

/* ---------------------------------------------------------------- */

type DotsProps = {
  title: string;
  total: number;
  step: number;
  names: StepNames;
  labels: { stepsLabel: string; stepGo: string };
  disabled?: boolean;
  onSelect: (index: number) => void;
  className?: string;
};

/** Kartın altındaki tıklanabilir aşama yuvarlakları (● ○ ○) + aktif aşama etiketi. */
export function StepDots({ title, total, step, names, labels, disabled, onSelect, className = "" }: DotsProps) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div role="group" aria-label={fill(labels.stepsLabel, { title })} className="-ml-2.5 flex">
        {Array.from({ length: total }, (_, index) => {
          const active = index === step;
          const name = stepName(names, total, index);
          return (
            <button
              key={index}
              type="button"
              data-wand-control
              disabled={disabled}
              aria-current={active ? "step" : undefined}
              aria-label={fill(labels.stepGo, { title, step: `${name} (${index + 1}/${total})` })}
              onClick={() => !active && onSelect(index)}
              className="group/dot grid size-11 place-items-center disabled:cursor-wait"
            >
              <span
                aria-hidden="true"
                className={`block size-2.5 rounded-full border transition-[background-color,border-color,transform] duration-(--dur-fast) ${
                  active
                    ? "scale-110 border-brass bg-brass"
                    : "border-cream-muted bg-transparent group-hover/dot:border-brass group-hover/dot:bg-brass/30"
                }`}
              />
            </button>
          );
        })}
      </div>
      <p aria-hidden="true" className="type-timecode text-brass">
        {stepBadge(names, total, step)}
      </p>
    </div>
  );
}

/** Çarpma anında karttan dışa açılan ince pirinç halka (CSS animasyonu, reduced-motion'da kapalı). */
export function WaveRing() {
  return (
    <span
      aria-hidden="true"
      className="wave-ring pointer-events-none absolute top-1/2 left-1/2 z-20 size-[140%] rounded-full border border-brass-light/70"
    />
  );
}
