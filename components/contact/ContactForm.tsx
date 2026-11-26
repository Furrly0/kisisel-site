"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { AlertCircle, ArrowRight, CheckCircle2, LoaderCircle, Mail, RotateCcw } from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { formspreeEndpoint, isFormspreeConfigured } from "@/lib/formspree";
import { duration, ease } from "@/lib/motion";

const fields = ["name", "email", "subject", "message"] as const;
type Field = (typeof fields)[number];
type Values = Record<Field, string>;
type Errors = Partial<Record<Field, string>>;
type Status = "idle" | "sending" | "success" | "preview" | "error";

export type ContactFormLabels = {
  title: string;
  requiredHint: string;
  fields: Values;
  submit: string;
  sending: string;
  reset: string;
  errorSummary: string;
  messageCount: string;
  errors: {
    nameRequired: string;
    emailRequired: string;
    emailInvalid: string;
    subjectRequired: string;
    messageRequired: string;
    messageShort: string;
  };
  success: { title: string; text: string; again: string };
  previewTitle: string;
  previewText: string;
  previewMailto: string;
  failure: string;
  mailtoFallback: string;
};

const empty: Values = { name: "", email: "", subject: "", message: "" };
const MESSAGE_MIN = 10;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function validate(values: Values, e: ContactFormLabels["errors"]): Errors {
  const errors: Errors = {};
  const v = (key: Field) => values[key].trim();
  if (!v("name")) errors.name = e.nameRequired;
  if (!v("email")) errors.email = e.emailRequired;
  else if (!EMAIL_RE.test(v("email"))) errors.email = e.emailInvalid;
  if (!v("subject")) errors.subject = e.subjectRequired;
  if (!v("message")) errors.message = e.messageRequired;
  else if (v("message").length < MESSAGE_MIN) errors.message = e.messageShort;
  return errors;
}

function mailtoHref(to: string, values: Values): string {
  const body = `${values.message.trim()}\n\n— ${values.name.trim()} <${values.email.trim()}>`;
  return `mailto:${to}?subject=${encodeURIComponent(values.subject.trim())}&body=${encodeURIComponent(body)}`;
}

const autoComplete: Record<Field, string> = { name: "name", email: "email", subject: "off", message: "off" };

/** Formspree uyumlu, erişilebilir iletişim formu. Kimlik yer tutucuysa önizleme onayı gösterir. */
export function ContactForm({ labels, email }: { labels: ContactFormLabels; email: string }) {
  const reduce = useReducedMotion();
  const [values, setValues] = useState<Values>(empty);
  const [errors, setErrors] = useState<Errors>({});
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [sent, setSent] = useState<Values>(empty);
  const refs = useRef<Partial<Record<Field, HTMLInputElement | HTMLTextAreaElement | null>>>({});
  const cardRef = useRef<HTMLDivElement>(null);

  const hasErrors = Object.keys(errors).length > 0;
  const dirty = fields.some((key) => values[key] !== "");
  const sending = status === "sending";

  function onChange(event: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) {
    const next = { ...values, [event.target.name]: event.target.value } as Values;
    setValues(next);
    // İlk gönderim denemesinden sonra hatalar yazarken canlı güncellenir.
    if (submitted) setErrors(validate(next, labels.errors));
    if (status === "error") setStatus("idle");
  }

  function onBlur(key: Field) {
    if (!values[key]) return;
    const fieldError = validate(values, labels.errors)[key];
    setErrors((prev) => {
      const next = { ...prev };
      if (fieldError) next[key] = fieldError;
      else delete next[key];
      return next;
    });
  }

  function reset() {
    setValues(empty);
    setErrors({});
    setSubmitted(false);
    setStatus("idle");
    window.requestAnimationFrame(() => refs.current.name?.focus());
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (sending) return;
    setSubmitted(true);
    const found = validate(values, labels.errors);
    setErrors(found);
    const first = fields.find((key) => found[key]);
    if (first) {
      refs.current[first]?.focus();
      return;
    }

    setStatus("sending");
    const snapshot = { ...values };
    try {
      if (isFormspreeConfigured) {
        const data = new FormData(event.currentTarget);
        data.set("_subject", snapshot.subject.trim());
        data.set("_replyto", snapshot.email.trim());
        const response = await fetch(formspreeEndpoint, {
          method: "POST",
          body: data,
          headers: { Accept: "application/json" },
        });
        if (!response.ok) throw new Error(String(response.status));
        setStatus("success");
      } else {
        // Yer tutucu kimlik: ağ isteği yok, gerçekçi kısa bir bekleme ve önizleme onayı.
        await new Promise((resolve) => window.setTimeout(resolve, 900));
        setStatus("preview");
      }
      setSent(snapshot);
      setValues(empty);
      setSubmitted(false);
      window.requestAnimationFrame(() => cardRef.current?.focus());
    } catch {
      setStatus("error");
    }
  }

  const done = status === "success" || status === "preview";
  const live =
    status === "sending"
      ? labels.sending
      : status === "success"
        ? `${labels.success.title}. ${labels.success.text}`
        : status === "preview"
          ? `${labels.previewTitle}. ${labels.previewText}`
          : status === "error"
            ? labels.failure
            : submitted && hasErrors
              ? labels.errorSummary
              : "";

  const fade = {
    initial: reduce ? { opacity: 0 } : { opacity: 0, y: 24 },
    animate: { opacity: 1, y: 0 },
    exit: reduce ? { opacity: 0 } : { opacity: 0, y: -12 },
    transition: { duration: reduce ? duration.reduced : duration.base, ease: ease.credit },
  };

  return (
    <div>
      <p className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {live}
      </p>

      <AnimatePresence mode="wait" initial={false}>
        {done ? (
          <motion.div
            key="card"
            ref={cardRef}
            tabIndex={-1}
            className="border border-seam bg-wine p-6 outline-none md:p-10"
            {...fade}
          >
            <p className="type-timecode flex items-center gap-2 text-cream-muted">
              <CheckCircle2 aria-hidden="true" className="size-4 text-signal-ok" />
              {status === "preview" ? labels.previewTitle : labels.success.title}
            </p>
            <p className="type-display-lg mt-6 break-words">{labels.success.title}</p>
            <p className="mt-6 max-w-[52ch] text-cream-muted">
              {status === "preview" ? labels.previewText : labels.success.text}
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-2">
              {status === "preview" && (
                <a
                  href={mailtoHref(email, sent)}
                  className="group type-label inline-flex min-h-11 items-center gap-3 bg-bordo px-7 py-[18px] text-cream transition-colors duration-(--dur-fast) hover:bg-bordo-deep"
                >
                  <Mail aria-hidden="true" className="size-4" />
                  {labels.previewMailto}
                </a>
              )}
              <button type="button" onClick={reset} className="type-label link-signal inline-flex min-h-11 items-center gap-2 text-cream">
                <RotateCcw aria-hidden="true" className="size-4" />
                {labels.success.again}
              </button>
            </div>
          </motion.div>
        ) : (
          <motion.form
            key="form"
            noValidate
            onSubmit={onSubmit}
            aria-labelledby="form-basligi"
            aria-busy={sending}
            {...fade}
          >
            <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-seam pb-6">
              <h2 id="form-basligi" className="type-heading">
                {labels.title}
              </h2>
              <p className="type-timecode text-cream-muted">{labels.requiredHint}</p>
            </div>

            {/* Formspree bal küpü: botlar doldurur, insanlar görmez. */}
            <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
              <label htmlFor="_gotcha">_gotcha</label>
              <input id="_gotcha" name="_gotcha" type="text" tabIndex={-1} autoComplete="off" />
            </div>

            <div className="mt-8 grid gap-x-6 gap-y-8 md:grid-cols-2">
              {fields.map((key, i) => {
                const id = `iletisim-${key}`;
                const error = errors[key];
                const isMessage = key === "message";
                const common = {
                  id,
                  name: key,
                  value: values[key],
                  onChange,
                  onBlur: () => onBlur(key),
                  required: true,
                  disabled: sending,
                  "aria-required": true,
                  "aria-invalid": error ? true : undefined,
                  "aria-describedby": [error ? `${id}-hata` : "", isMessage ? `${id}-sayac` : ""].filter(Boolean).join(" ") || undefined,
                  className: `field-input ${isMessage ? "min-h-44 resize-y" : ""}`,
                };
                return (
                  <div key={key} className={key === "subject" || isMessage ? "md:col-span-2" : ""}>
                    <label htmlFor={id} className="type-label flex items-baseline gap-3 text-cream">
                      <span aria-hidden="true" className="type-timecode text-cream-muted">
                        {String(i + 1).padStart(2, "0")}
                      </span>
                      {labels.fields[key]}
                    </label>
                    {isMessage ? (
                      <textarea ref={(el) => void (refs.current[key] = el)} rows={6} {...common} />
                    ) : (
                      <input
                        ref={(el) => void (refs.current[key] = el)}
                        type={key === "email" ? "email" : "text"}
                        inputMode={key === "email" ? "email" : undefined}
                        autoComplete={autoComplete[key]}
                        spellCheck={key === "email" ? false : undefined}
                        {...common}
                      />
                    )}
                    <div className="mt-2 flex min-h-5 items-start justify-between gap-4">
                      <AnimatePresence initial={false}>
                        {error && (
                          <motion.p
                            key={error}
                            id={`${id}-hata`}
                            className="flex items-start gap-2 text-sm text-signal-error"
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            exit={{ opacity: 0 }}
                            transition={{ duration: duration.fast }}
                          >
                            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                            {error}
                          </motion.p>
                        )}
                      </AnimatePresence>
                      {isMessage && (
                        <p id={`${id}-sayac`} className="type-timecode ml-auto shrink-0 pt-0.5 tabular-nums text-cream-muted">
                          {values.message.trim().length} / {MESSAGE_MIN}+ {labels.messageCount}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {status === "error" && (
              <div role="alert" className="mt-8 flex gap-3 border-l-2 border-signal-error bg-wine p-4 text-sm">
                <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-signal-error" />
                <p>
                  {labels.failure}{" "}
                  <a href={mailtoHref(email, values)} className="link-signal whitespace-nowrap text-cream">
                    {labels.mailtoFallback}
                  </a>
                </p>
              </div>
            )}

            <div className="mt-10 flex flex-wrap items-center gap-x-8 gap-y-3">
              <button
                type="submit"
                disabled={sending}
                className="group type-label inline-flex min-h-11 items-center gap-3 bg-bordo px-7 py-[18px] text-cream transition-colors duration-(--dur-fast) hover:bg-bordo-deep disabled:cursor-progress disabled:bg-bordo-deep"
              >
                {sending ? labels.sending : labels.submit}
                {sending ? (
                  <LoaderCircle aria-hidden="true" className="size-4 animate-spin motion-reduce:animate-none" />
                ) : (
                  <ArrowRight
                    aria-hidden="true"
                    className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-1 motion-reduce:transition-none"
                  />
                )}
              </button>
              <button
                type="button"
                onClick={reset}
                disabled={!dirty || sending}
                className="type-label inline-flex min-h-11 items-center gap-2 text-cream-muted transition-colors duration-(--dur-fast) hover:text-cream disabled:cursor-not-allowed disabled:opacity-40"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                {labels.reset}
              </button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>
    </div>
  );
}
