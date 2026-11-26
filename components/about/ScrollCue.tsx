/**
 * Sinematik sahnelerin altındaki ortak yönlendirme: "Devam etmek için kaydırın ↓".
 * Ok işareti metinden ayrılıp hafifçe salınır (reduced-motion'da sabit). Metin ekran okuyucuda aynen okunur.
 */
export function ScrollCue({ text, className = "" }: { text: string; className?: string }) {
  const [before, after = ""] = text.split("↓");
  const hasArrow = text.includes("↓");
  return (
    <p className={`type-timecode flex items-center justify-center gap-2 text-cream-muted ${className}`}>
      <span>{before.trim()}</span>
      {hasArrow && (
        <span aria-hidden="true" className="scroll-cue-arrow inline-block text-brass">
          ↓
        </span>
      )}
      {after.trim() && <span>{after.trim()}</span>}
    </p>
  );
}
