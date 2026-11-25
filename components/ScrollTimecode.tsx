"use client";

import { useMotionValueEvent, useScroll } from "framer-motion";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef } from "react";

const FPS = 24;
/** Sayfanın başından sonuna kadar "oynayan" süre (saniye). */
const RUNTIME_SECONDS = 150;

const pad = (value: number) => String(value).padStart(2, "0");

/** Scroll ilerlemesini SS:DD:SN:KR biçiminde sayar. Dekoratiftir. */
export function ScrollTimecode({ className = "" }: { className?: string }) {
  const timeRef = useRef<HTMLSpanElement>(null);
  const frameRef = useRef<HTMLSpanElement>(null);
  const pathname = usePathname();
  const { scrollY } = useScroll();

  // Metin doğrudan DOM'a yazılır; her scroll karesinde React render'ı tetiklenmez.
  const update = useCallback(() => {
    const root = document.documentElement;
    const range = root.scrollHeight - root.clientHeight;
    const progress = range > 0 ? Math.min(Math.max(window.scrollY / range, 0), 1) : 0;
    const totalFrames = Math.round(progress * RUNTIME_SECONDS * FPS);
    const seconds = Math.floor(totalFrames / FPS);
    const clock = [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60];

    if (timeRef.current) timeRef.current.textContent = `${clock.map(pad).join(":")}:`;
    if (frameRef.current) frameRef.current.textContent = pad(totalFrames % FPS);
  }, []);

  useMotionValueEvent(scrollY, "change", update);

  // Sayfa, içerik yüksekliği veya pencere boyu değişince yeniden hesapla.
  useEffect(() => {
    const observer = new ResizeObserver(update);
    observer.observe(document.body);
    window.addEventListener("resize", update);
    update();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [pathname, update]);

  return (
    <div aria-hidden="true" className={`type-timecode pointer-events-none text-bone-muted ${className}`}>
      <span ref={timeRef}>00:00:00:</span>
      <span ref={frameRef} className="text-electric">
        00
      </span>
    </div>
  );
}
