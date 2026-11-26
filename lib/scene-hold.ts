"use client";

/**
 * Sinematik sahne beklemeleri için ortak, modül düzeyi durum:
 * - Programatik kaydırma (SectionNav, sahne çıkışları) sırasında tüm beklemeler bypass edilir.
 * - Kullanıcı girdisi (tekerlek, dokunma, klavye, kaydırma çubuğu) zamanı izlenir; böylece
 *   sayfa yükleme / hash / scroll restoration sıçramaları beklemeyi tetiklemez.
 */

let bypassUntil = 0;
let lastInput = 0;
const bypassListeners = new Set<() => void>();
let tracking = false;

const now = () => performance.now();

/** Programatik kaydırma başlıyor: aktif beklemeler iptal, kaydırma bitene kadar yenisi kurulmaz. */
export function bypassSceneHolds(maxMs = 2500) {
  bypassUntil = now() + maxMs;
  bypassListeners.forEach((fn) => fn());
  if (typeof window === "undefined" || !("onscrollend" in window)) return;
  const done = () => {
    bypassUntil = Math.min(bypassUntil, now() + 150);
  };
  window.addEventListener("scrollend", done, { once: true });
}

export const sceneHoldsBypassed = () => now() < bypassUntil;

export function onSceneHoldBypass(fn: () => void) {
  bypassListeners.add(fn);
  return () => {
    bypassListeners.delete(fn);
  };
}

/** Son kullanıcı kaydırma girdisinden beri geçen süre (ms). */
export const sinceUserInput = () => now() - lastInput;

export function trackUserScrollInput() {
  if (tracking || typeof window === "undefined") return;
  tracking = true;
  const mark = () => {
    lastInput = now();
  };
  const opts = { passive: true, capture: true } as const;
  window.addEventListener("wheel", mark, opts);
  window.addEventListener("touchstart", mark, opts);
  window.addEventListener("touchmove", mark, opts);
  // Dokunmatik momentum parmak kalktıktan sonra da sürer.
  window.addEventListener("touchend", () => (lastInput = now() + 1200), opts);
  window.addEventListener("keydown", mark, opts);
  window.addEventListener(
    "pointerdown",
    (event) => {
      if (event.target === document.documentElement) mark();
    },
    opts,
  );
}
