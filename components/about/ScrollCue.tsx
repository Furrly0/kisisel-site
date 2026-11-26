import type { CSSProperties } from "react";
import { HOLD_MS, type HoldState } from "@/lib/use-scene-hold";

/**
 * Sinematik sahnelerin altındaki ortak yönlendirme: "Devam etmek için kaydırın ↓".
 * Ok işareti metinden ayrılıp hafifçe salınır (reduced-motion'da sabit). Metin ekran okuyucuda aynen okunur.
 * `hold` verilirse altında sahne beklemesi süresince dolan ince pirinç bir çizgi görünür.
 */
export function ScrollCue({
  text,
  className = "",
  hold,
  holdMs = HOLD_MS.flight,
}: {
  text: string;
  className?: string;
  hold?: HoldState;
  holdMs?: number;
}) {
  const [before, after = ""] = text.split("↓");
  const hasArrow = text.includes("↓");
  const line = (
    <p className={`type-timecode flex items-center justify-center gap-2 text-cream-muted ${hold === undefined ? className : ""}`}>
      <span>{before.trim()}</span>
      {hasArrow && (
        <span aria-hidden="true" className="scroll-cue-arrow inline-block text-brass">
          ↓
        </span>
      )}
      {after.trim() && <span>{after.trim()}</span>}
    </p>
  );
  if (hold === undefined) return line;

  const visible = hold === "waiting" || hold === "holding";
  return (
    <div className={`flex flex-col items-center gap-2.5 ${className}`}>
      {line}
      <span
        aria-hidden="true"
        className="relative block h-px w-28 overflow-hidden bg-seam transition-opacity duration-500 md:w-36"
        style={{ opacity: visible ? 1 : 0, transitionDelay: visible ? "0ms" : "350ms" }}
      >
        <span
          key={hold === "holding" ? "dolum" : "bos"}
          className="absolute inset-0 origin-left bg-brass shadow-[0_0_8px_rgb(245_208_138/0.55)]"
          style={
            hold === "holding"
              ? ({ "--hold-ms": `${holdMs}ms`, transform: "scaleX(0)", animation: "hold-fill var(--hold-ms) linear forwards" } as CSSProperties)
              : { transform: hold === "done" ? "scaleX(1)" : "scaleX(0)" }
          }
        />
      </span>
    </div>
  );
}
