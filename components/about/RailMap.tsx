"use client";

import { useReducedMotion } from "framer-motion";
import { useState, type ReactNode } from "react";

type Stop = { title: string; text: string };
type Preset = "classic" | "middle" | "right";

export type RailLabels = {
  figureLabel: string;
  hint: string;
  presetsLabel: string;
  presets: Record<Preset, string>;
  rangeLabel: string;
  classic: { label: string; end: string; stops: Stop[] };
  right: { label: string; badge: string; summary: string; stops: Stop[] };
};

const MIN = 0;
const MAX = 100;
const PRESETS: Record<Preset, number> = { classic: 100, middle: 50, right: 0 };
/** Aktif buton sürgünün anlık konumundan türetilir. */
const presetAt = (pos: number): Preset => (pos >= 90 ? "classic" : pos <= 10 ? "right" : "middle");
const ORDER: Preset[] = ["classic", "middle", "right"];

/**
 * Aynı hücrede iki metni üst üste koyar; görünmeyen eş metin hücreyi ikisinin en uzununa sabitler.
 * Böylece iki katmanın satırları birebir aynı yükseklikte kalır ve perde kayarken metinler hizalı değişir.
 */
function Twin({ own, other, className = "" }: { own: ReactNode; other: ReactNode; className?: string }) {
  return (
    <span className={`grid ${className}`}>
      <span className="[grid-area:1/1]">{own}</span>
      <span aria-hidden="true" className="invisible [grid-area:1/1]">
        {other}
      </span>
    </span>
  );
}

type LayerProps = {
  kind: "classic" | "right";
  labels: RailLabels;
};

/** Ortak katman iskeleti: üst satır (ray adı + rozet), 3 sütun/satır, alt özet. Klasik ve doğru yol aynı ızgarayı paylaşır. */
function Layer({ kind, labels }: LayerProps) {
  const classic = kind === "classic";
  const { classic: c, right: r } = labels;
  const own = classic ? c : r;
  const other = classic ? r : c;
  const classicSummary = c.stops[3] ? `${c.stops[3].title} — ${c.stops[3].text}` : "";
  const summary = classic ? classicSummary : r.summary;
  const otherSummary = classic ? r.summary : classicSummary;

  return (
    <div className="flex h-full flex-col gap-8 px-9 py-7 sm:px-12 md:gap-12 md:py-10">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Twin
          className={`type-timecode max-w-[44ch] ${classic ? "text-cream-muted/60" : "text-cream-muted"}`}
          own={own.label}
          other={other.label}
        />
        <span
          className={`type-timecode border px-2.5 py-1 ${
            classic ? "border-dashed border-cream-muted/30 text-cream-muted/60" : "border-bordo bg-bordo/15 text-cream"
          }`}
        >
          {classic ? c.end : r.badge}
        </span>
      </div>

      <ol className="grid gap-6 md:grid-cols-3 md:gap-10">
        {[0, 1, 2].map((i) => {
          const stop = own.stops[i];
          const twin = other.stops[i];
          if (!stop) return null;
          const accent = i === 2 ? "bordo" : "brass";
          return (
            <li
              key={i}
              className={`grid grid-cols-[3.25rem_1fr] gap-x-4 border-t pt-4 md:grid-cols-1 md:gap-y-4 md:pt-6 ${
                classic
                  ? "border-dashed border-cream-muted/25"
                  : accent === "bordo"
                    ? "border-bordo/80"
                    : "border-brass/50"
              }`}
            >
              <span
                aria-hidden="true"
                className={`font-display text-4xl leading-none font-semibold tabular-nums md:text-6xl ${
                  classic ? "text-cream-muted/25" : accent === "bordo" ? "text-bordo" : "text-brass"
                }`}
              >
                {String(i + 1).padStart(2, "0")}
              </span>
              <span className="flex flex-col gap-2">
                <Twin
                  className={`type-label ${
                    classic ? "text-cream-muted/70 line-through decoration-bordo/60 decoration-1" : "text-cream"
                  }`}
                  own={stop.title}
                  other={twin?.title ?? ""}
                />
                <Twin
                  className={`text-sm leading-relaxed ${classic ? "text-cream-muted/45" : "text-cream-muted"}`}
                  own={stop.text}
                  other={twin?.text ?? ""}
                />
              </span>
            </li>
          );
        })}
      </ol>

      <Twin
        className={`mt-auto font-serif text-lg italic md:text-xl ${classic ? "text-cream-muted/45" : "text-brass"}`}
        own={summary}
        other={otherSummary}
      />
    </div>
  );
}

/**
 * Doğru Yol Şeması — Sürgülü Karşılaştırma Perdesi.
 * Altta Doğru Yol, üstte `clip-path` ile kesilen Klasik Yöntem katmanı; pirinç perde çizgisi tam sahneyi
 * kaplayan erişilebilir bir `range` ile fare, dokunma ve klavyeden sürülür. Hızlı geçiş butonları perdeyi
 * yumuşakça kaydırır; reduced-motion'da geçiş anında olur, sürgü yine tam çalışır.
 */
export function RailMap({ labels }: { labels: RailLabels }) {
  const reduce = useReducedMotion() ?? false;
  const [pos, setPos] = useState(PRESETS.classic);
  const [smooth, setSmooth] = useState(false);
  const glide = smooth && !reduce ? "transition-[clip-path,left] duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]" : "";
  const active = presetAt(pos);

  return (
    <figure aria-label={labels.figureLabel} className="border border-seam bg-velvet">
      <div className="flex flex-col gap-3 border-b border-seam bg-[#120D0F] px-5 py-3 sm:px-8 md:flex-row md:items-center md:justify-between md:px-10">
        <p className="type-timecode text-brass">{labels.hint}</p>
        <div role="group" aria-label={labels.presetsLabel} className="flex flex-wrap gap-2">
          {ORDER.map((p) => {
            const on = active === p;
            const isRight = p === "right";
            return (
              <button
                key={p}
                type="button"
                aria-pressed={on}
                onClick={() => {
                  setSmooth(true);
                  setPos(PRESETS[p]);
                }}
                className={`type-timecode min-h-11 border px-3.5 transition-colors duration-(--dur-fast) motion-reduce:transition-none ${
                  on
                    ? "border-bordo bg-bordo text-cream"
                    : isRight
                      ? "border-bordo/70 text-cream hover:bg-bordo/20"
                      : "border-seam text-cream-muted hover:border-brass/60 hover:text-cream"
                }`}
              >
                {labels.presets[p]}
              </button>
            );
          })}
        </div>
      </div>

      <div className="relative grid select-none">
        {/* Alt katman — Doğru Yol */}
        <div className="overflow-hidden border-t border-brass/40 bg-[linear-gradient(180deg,#191013_0%,#0D0A0B_100%)] [grid-area:1/1]">
          <Layer kind="right" labels={labels} />
        </div>

        {/* Üst katman — Klasik Yöntem, perdeyle kesilir */}
        <div
          className={`overflow-hidden bg-[#100C0D] [grid-area:1/1] ${glide}`}
          style={{ clipPath: `inset(0 ${100 - pos}% 0 0)` }}
        >
          <Layer kind="classic" labels={labels} />
        </div>

        <input
          type="range"
          min={MIN}
          max={MAX}
          step={1}
          value={pos}
          aria-label={labels.rangeLabel}
          onChange={(e) => {
            setSmooth(false);
            setPos(Number(e.target.value));
          }}
          className="peer absolute inset-0 z-20 m-0 h-full w-full cursor-ew-resize touch-pan-y appearance-none bg-transparent opacity-0"
        />

        {/* Perde çizgisi + tutamak (yalnızca görsel; etkileşim range üzerinden) */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-y-0 z-10 w-0.5 -translate-x-1/2 bg-brass shadow-[0_0_12px_rgb(201_164_108/0.35)] ${glide}`}
          style={{ left: `${pos}%` }}
        />
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute top-1/2 z-10 grid size-8 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full border border-brass-light/60 bg-brass text-base md:size-11 md:text-lg leading-none text-velvet shadow-[0_4px_18px_rgb(0_0_0/0.5)] peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-brass ${glide}`}
          style={{ left: `${pos}%` }}
        >
          ⇄
        </div>
      </div>
    </figure>
  );
}
