/** Görsel dosyası henüz yokken: çizgili boş kare + künye. Sahte görsel kullanılmaz. */
export function FramePlaceholder({ alt, label }: { alt: string; label: string }) {
  return (
    <div
      role="img"
      aria-label={`${alt} (${label})`}
      className="flex size-full items-end border border-night-line bg-night-ink bg-[repeating-linear-gradient(135deg,var(--color-night-line)_0_1px,transparent_1px_14px)] p-4"
    >
      <span aria-hidden="true" className="type-timecode bg-night-ink px-2 py-1 text-bone-muted">
        {label}
      </span>
    </div>
  );
}
