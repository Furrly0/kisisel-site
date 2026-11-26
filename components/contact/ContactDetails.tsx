"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Check, Copy, ExternalLink, Mail, MapPin, Phone } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { duration, ease } from "@/lib/motion";

type Labels = {
  info: string;
  address: string;
  maps: string;
  phone: string;
  phoneNote: string;
  email: string;
  copy: string;
  copied: string;
  copyFailed: string;
  copyAria: string;
  copiedAnnounce: string;
  noteSlate: string;
  noteTitle: string;
  noteText: string;
  fromVision: string;
};

type Props = {
  labels: Labels;
  address: { organization: string; street: string; locality: string };
  mapsHref: string;
  phone: string;
  phoneHref: string;
  email: string;
};

type CopyState = "idle" | "copied" | "failed";

async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Eski tarayıcı / izin yok: gizli textarea yedeği.
    try {
      const area = document.createElement("textarea");
      area.value = text;
      area.setAttribute("readonly", "");
      area.style.position = "fixed";
      area.style.opacity = "0";
      document.body.appendChild(area);
      area.select();
      const ok = document.execCommand("copy");
      area.remove();
      return ok;
    } catch {
      return false;
    }
  }
}

const row = "grid grid-cols-[2.5rem_1fr] gap-x-3 border-t border-seam py-6";
const index = "type-timecode pt-1 text-cream-muted";
const label = "type-label mb-2 flex items-center gap-2 text-cream-muted";
const icon = "size-4 shrink-0";
const link = "link-signal inline-flex min-h-11 items-center gap-2 text-cream";

/** Sol kolon: adres + harita, telefon, e-posta (kopyala) ve Vizyon'dan gelenlere sahne notu. */
export function ContactDetails({ labels, address, mapsHref, phone, phoneHref, email }: Props) {
  const reduce = useReducedMotion();
  const [copy, setCopy] = useState<CopyState>("idle");
  const [fromVision, setFromVision] = useState(false);
  const timer = useRef<number | undefined>(undefined);

  useEffect(() => {
    setFromVision(new URLSearchParams(window.location.search).get("sahne") === "vizyon");
    return () => window.clearTimeout(timer.current);
  }, []);

  async function onCopy() {
    const ok = await copyText(email);
    setCopy(ok ? "copied" : "failed");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setCopy("idle"), 2200);
  }

  const swap = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: "60%" },
    animate: { opacity: 1, y: "0%" },
    exit: reduce ? { opacity: 0 } : { opacity: 0, y: "-60%" },
    transition: { duration: reduce ? duration.reduced : duration.fast, ease: ease.credit },
  };

  return (
    <div>
      <h2 className="sr-only">{labels.info}</h2>

      <address className="not-italic">
        <div className={row}>
          <span aria-hidden="true" className={index}>
            01
          </span>
          <div>
            <p className={label}>
              <MapPin aria-hidden="true" className={icon} />
              {labels.address}
            </p>
            <p className="max-w-[34ch] leading-relaxed">
              {address.organization}
              <br />
              {address.street}
              <br />
              {address.locality}
            </p>
            <a href={mapsHref} target="_blank" rel="noopener noreferrer" className={`${link} mt-2`}>
              {labels.maps}
              <ExternalLink aria-hidden="true" className="size-3.5" />
            </a>
          </div>
        </div>

        <div className={row}>
          <span aria-hidden="true" className={index}>
            02
          </span>
          <div>
            <p className={label}>
              <Phone aria-hidden="true" className={icon} />
              {labels.phone}
            </p>
            <a href={phoneHref} className={`${link} type-heading tabular-nums`}>
              {phone}
            </a>
            <p className="mt-1 text-sm text-cream-muted">{labels.phoneNote}</p>
          </div>
        </div>

        <div className={`${row} border-b`}>
          <span aria-hidden="true" className={index}>
            03
          </span>
          <div className="min-w-0">
            <p className={label}>
              <Mail aria-hidden="true" className={icon} />
              {labels.email}
            </p>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
              <a href={`mailto:${email}`} className={`${link} break-all`}>
                {email}
              </a>
              <button
                type="button"
                onClick={onCopy}
                aria-label={labels.copyAria}
                className="type-label inline-flex min-h-11 min-w-11 items-center gap-2 border border-seam px-3 text-cream transition-colors duration-(--dur-fast) hover:border-brass"
              >
                <span className="relative inline-flex size-4 overflow-hidden" aria-hidden="true">
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span key={copy} className="absolute inset-0" {...swap}>
                      {copy === "copied" ? (
                        <Check className={`${icon} text-signal-ok`} />
                      ) : (
                        <Copy className={`${icon} text-brass`} />
                      )}
                    </motion.span>
                  </AnimatePresence>
                </span>
                <span className="relative inline-grid overflow-hidden" aria-hidden="true">
                  {/* En uzun etiket genişliği sabitler; kopyalandıktan sonra düğme zıplamaz. */}
                  <span className="invisible col-start-1 row-start-1">
                    {[labels.copy, labels.copied, labels.copyFailed].sort((a, b) => b.length - a.length)[0]}
                  </span>
                  <AnimatePresence initial={false} mode="popLayout">
                    <motion.span key={copy} className="col-start-1 row-start-1" {...swap}>
                      {copy === "copied" ? labels.copied : copy === "failed" ? labels.copyFailed : labels.copy}
                    </motion.span>
                  </AnimatePresence>
                </span>
              </button>
            </div>
            <p className="sr-only" role="status" aria-live="polite">
              {copy === "copied" ? labels.copiedAnnounce : copy === "failed" ? labels.copyFailed : ""}
            </p>
          </div>
        </div>
      </address>

      <aside
        aria-labelledby="sahne-notu"
        className={`mt-12 border-l pl-6 transition-colors duration-(--dur-base) ${fromVision ? "border-brass" : "border-bordo"}`}
      >
        <p className="type-timecode flex items-center gap-2 text-cream-muted">
          {fromVision && <span aria-hidden="true" className="size-1.5 rounded-full bg-brass" />}
          {fromVision ? labels.fromVision : labels.noteSlate}
        </p>
        <p id="sahne-notu" className="mt-4 font-serif text-2xl leading-snug text-cream">
          {labels.noteTitle}
        </p>
        <p className="mt-3 max-w-[44ch] text-cream-muted">{labels.noteText}</p>
      </aside>
    </div>
  );
}
