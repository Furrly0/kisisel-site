"use client";

import { useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState, type RefObject } from "react";
import { onSceneHoldBypass, sceneHoldsBypassed, sinceUserInput, trackUserScrollInput } from "@/lib/scene-hold";

/** Kaydırma çubuğundaki görünür durum: idle → (waiting) → holding (çizgi dolar) → done. */
export type HoldState = "idle" | "waiting" | "holding" | "done";

type Status = "armed" | "locked" | "released";

type Options = {
  /** `useScroll({ offset: ["start start", "end end"] })` ile aynı ölçek: kapı bu ilerlemede (0–1). */
  sectionRef: RefObject<HTMLElement | null>;
  at: number;
  /** Bekleme sayacı ancak sahne hazırsa başlar (ör. büyü finali ekrana oturdu). */
  ready?: boolean;
  duration?: number;
  enabled?: boolean;
};

/** Sahne başına okuma beklemesi (ms); ScrollCue çizgisi de aynı süreyle dolar. */
export const HOLD_MS = { vision: 2000, whyTitle: 1500, flight: 1500 } as const;

/** Hazır olmayan sahnede bile kilit en geç bu kadar ek süre sonra kalkar. */
const MAX_WAIT = 5000;
/** Kapıyı geçişin "kullanıcı kaydırması" sayılması için son girdiden bu yana en fazla süre. */
const INTENT_MS = 1200;

const absTop = (el: HTMLElement) => window.scrollY + el.getBoundingClientRect().top;

const isEditable = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(target.tagName) || target.getAttribute("role") === "button");

/**
 * Sinematik sahne duraklatması: aşağı kaydırırken sahnenin `at` noktasındaki kapıda, sahne hazır
 * olunca `duration` ms okuma süresi tanır. Sayfa asla kilitli kalmaz:
 * - yukarı kaydırma her zaman serbest; yalnızca kapının ötesine (aşağı) geçiş tutulur,
 * - programatik kaydırma (bypassSceneHolds) tüm beklemeleri anında iptal eder,
 * - aşağı geçişte bir kez çalışır; sahnenin tamamen üstüne çıkılınca yeniden kurulur,
 * - zamanlayıcı süre sonunda (hazır değilse MAX_WAIT ile) kilidi garantili kaldırır,
 * - prefers-reduced-motion: hiç çalışmaz.
 */
export function useSceneHold({ sectionRef, at, ready = true, duration = 1500, enabled = true }: Options): HoldState {
  const reduce = useReducedMotion() ?? false;
  const on = enabled && !reduce;
  const [status, setStatusState] = useState<Status>("armed");
  const statusRef = useRef<Status>("armed");
  const atRef = useRef(at);
  atRef.current = at;

  const setStatus = (next: Status) => {
    statusRef.current = next;
    setStatusState(next);
  };
  const setRef = useRef(setStatus);
  setRef.current = setStatus;

  /* Kapı takibi: kapıyı aşağı geçişte kilitle, kilitliyken kapının ötesini kıs, sahne üstünde yeniden kur. */
  useEffect(() => {
    if (!on) return;
    trackUserScrollInput();
    const geometry = () => {
      const section = sectionRef.current;
      if (!section) return null;
      const top = absTop(section);
      const gate = Math.round(top + atRef.current * Math.max(0, section.offsetHeight - window.innerHeight));
      return { gate, rearm: top - window.innerHeight * 0.6 };
    };

    let lastY = window.scrollY;
    const initial = geometry();
    if (initial && lastY >= initial.gate) setRef.current("released");

    const onScroll = () => {
      const y = window.scrollY;
      const prev = lastY;
      lastY = y;
      const g = geometry();
      if (!g) return;
      const s = statusRef.current;
      if (y < g.rearm) {
        if (s !== "armed") setRef.current("armed");
        return;
      }
      if (s === "released") return;
      if (s === "armed") {
        if (y < g.gate) return;
        const userCrossing = prev < g.gate && !sceneHoldsBypassed() && sinceUserInput() < INTENT_MS;
        if (!userCrossing) {
          setRef.current("released");
          return;
        }
        setRef.current("locked");
      }
      if (y > g.gate + 1) window.scrollTo({ top: g.gate, behavior: "instant" });
    };

    const offBypass = onSceneHoldBypass(() => {
      if (statusRef.current === "locked") setRef.current("released");
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      offBypass();
      window.removeEventListener("scroll", onScroll);
    };
  }, [on, sectionRef]);

  /* Kilitliyken aşağı yönlü girdileri tut (tekerlek, dokunma, klavye). Yukarı her zaman serbest. */
  const locked = on && status === "locked";
  useEffect(() => {
    if (!locked) return;
    let touchY = 0;
    const onWheel = (event: WheelEvent) => {
      if (event.deltaY > 0 && !event.ctrlKey) event.preventDefault();
    };
    const onTouchStart = (event: TouchEvent) => {
      touchY = event.touches[0]?.clientY ?? 0;
    };
    const onTouchMove = (event: TouchEvent) => {
      const y = event.touches[0]?.clientY ?? touchY;
      if (touchY - y > 0 && event.cancelable) event.preventDefault();
      touchY = y;
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.altKey || event.metaKey) return;
      const down =
        event.key === "PageDown" || event.key === "ArrowDown" || event.key === "End" || (event.key === " " && !event.shiftKey);
      if (!down || isEditable(event.target)) return;
      event.preventDefault();
    };
    window.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("wheel", onWheel);
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("keydown", onKey);
    };
  }, [locked]);

  /* Zamanlayıcı: hazırsa `duration`, değilse en geç duration + MAX_WAIT sonra kilit kalkar. */
  useEffect(() => {
    if (!locked) return;
    const timer = window.setTimeout(() => setRef.current("released"), ready ? duration : duration + MAX_WAIT);
    return () => clearTimeout(timer);
  }, [locked, ready, duration]);

  if (!on) return "idle";
  if (status === "locked") return ready ? "holding" : "waiting";
  if (status === "released") return "done";
  return "idle";
}
