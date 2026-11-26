"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowRight, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { Dictionary } from "@/lib/i18n";
import { ease } from "@/lib/motion";

type Schedule = Dictionary["about"]["schedule"];
type Row = Schedule["rows"][number];
type Course = {
  code: string;
  summary: string;
  sections: { heading: string; text: string; topics: string[] }[];
  projects: boolean;
};
type Block = { row: Row; span: number };

/** 50 dakikalık ders saatleri: 08:30–09:20 … 16:30–17:20. */
const SLOTS = Array.from({ length: 9 }, (_, i) => {
  const hour = 8 + i;
  return { start: `${String(hour).padStart(2, "0")}:30`, end: `${String(hour + 1).padStart(2, "0")}:20` };
});

const LAB = /\s*\((Lab)\)$/;

/**
 * Haftalık ders programı: gerçek okul programı gibi ızgara <table>. Solda saat dilimleri (th scope="row"),
 * üstte günler (th scope="col"), iki saatlik dersler rowSpan ile tek blok. Mobilde yatay kaydırma,
 * saat sütunu yapışkan. Her ders bir buton: tıklayınca <dialog> içinde dersin içeriği açılır.
 */
export function ScheduleTable({ schedule, projectsHref }: { schedule: Schedule; projectsHref: string }) {
  const { headers, rows, caption, highlightCode, dialog: t } = schedule;
  const courses = schedule.courses as Course[];
  const reduce = useReducedMotion() ?? false;
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState<Row | null>(null);

  const days = [...new Set(rows.map((row) => row.day))];
  const grid: (Block | "covered" | null)[][] = SLOTS.map(() => days.map(() => null));
  for (const row of rows) {
    const [start, end] = row.time.split("–");
    const a = SLOTS.findIndex((slot) => slot.start === start);
    const b = SLOTS.findIndex((slot) => slot.end === end);
    const d = days.indexOf(row.day);
    if (a < 0 || b < a || d < 0) continue;
    grid[a][d] = { row, span: b - a + 1 };
    for (let k = a + 1; k <= b; k++) grid[k][d] = "covered";
  }

  useEffect(() => {
    const el = dialogRef.current;
    if (open && el && !el.open) el.showModal();
  }, [open]);

  const close = () => dialogRef.current?.close();
  const course = open ? courses.find((c) => c.code === open.code) : undefined;

  return (
    <>
      <div
        role="region"
        aria-labelledby="ders-programi-tablo"
        tabIndex={0}
        className="overflow-x-auto border border-seam -outline-offset-2"
      >
        <table className="w-full min-w-[46rem] table-fixed border-collapse text-left">
          <caption id="ders-programi-tablo" className="type-timecode border-b border-seam px-4 py-4 text-left text-cream-muted">
            {caption}
          </caption>
          <colgroup>
            <col className="w-[6.5rem]" />
            {days.map((day) => (
              <col key={day} />
            ))}
          </colgroup>
          <thead>
            <tr className="border-b border-seam">
              <th scope="col" className="type-timecode sticky left-0 z-10 bg-velvet px-3 py-4 font-medium text-cream-muted">
                {headers.time}
              </th>
              {days.map((day) => (
                <th
                  key={day}
                  scope="col"
                  className="border-l border-seam/60 bg-velvet px-3 py-4 font-display text-base font-semibold [font-stretch:87.5%]"
                >
                  {day}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {SLOTS.map((slot, s) => (
              <tr key={slot.start} className="h-[4.25rem] border-b border-seam/60 last:border-b-0">
                <th scope="row" className="type-timecode sticky left-0 z-10 bg-velvet px-3 align-top font-normal text-cream-muted">
                  <span className="block pt-3 text-cream">
                    <time dateTime={slot.start}>{slot.start}</time>
                  </span>
                  <span className="mt-1 block">
                    <time dateTime={slot.end}>{slot.end}</time>
                  </span>
                </th>
                {grid[s].map((cell, d) => {
                  if (cell === "covered") return null;
                  if (!cell) return <td key={days[d]} className="border-l border-seam/60" />;
                  const { row, span } = cell;
                  const highlight = row.code === highlightCode;
                  const lab = LAB.test(row.course);
                  const [start, end] = row.time.split("–");
                  return (
                    <td key={days[d]} rowSpan={span} className="h-px border-l border-seam/60 p-1 align-top">
                      <button
                        type="button"
                        onClick={() => setOpen(row)}
                        aria-haspopup="dialog"
                        aria-label={`${row.code} ${row.course}, ${row.day} ${row.time}, ${row.room}. ${t.open}`}
                        className={`group flex size-full flex-col items-start gap-1.5 border p-3 text-left -outline-offset-2 transition-colors duration-(--dur-fast) ${
                          highlight
                            ? "border-bordo/70 bg-wine shadow-[inset_3px_0_0_var(--color-bordo)] hover:border-brass"
                            : "border-seam bg-wine/70 hover:border-brass hover:bg-wine"
                        }`}
                      >
                        <span className="type-timecode flex w-full items-center justify-between gap-2 text-brass">
                          {row.code}
                          {lab && <span className="border border-brass/50 px-1 py-0.5 text-[0.625rem]">LAB</span>}
                        </span>
                        <span className="text-[0.875rem] leading-snug font-semibold text-cream">{row.course.replace(LAB, "")}</span>
                        <span className="type-timecode mt-auto text-cream-muted">
                          {start}–{end} · {row.room}
                        </span>
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <dialog
        ref={dialogRef}
        aria-labelledby="ders-detay-baslik"
        onClose={() => setOpen(null)}
        onClick={(event) => {
          if (event.target === event.currentTarget) close();
        }}
        className="m-auto max-h-[min(88svh,46rem)] w-[min(calc(100%-2rem),42rem)] overflow-y-auto border border-brass/50 bg-wine p-0 text-cream backdrop:bg-velvet/85"
      >
        {open && (
          <motion.article
            key={`${open.code}-${open.day}-${open.time}`}
            initial={reduce ? { opacity: 0 } : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: reduce ? 0.15 : 0.45, ease: ease.credit }}
            className="p-6 md:p-10"
          >
            <header className="flex items-start justify-between gap-4 border-b border-seam pb-5">
              <div>
                <p className="type-timecode text-brass">{open.code}</p>
                <h3 id="ders-detay-baslik" className="mt-3 font-display text-[clamp(1.5rem,4vw,2.25rem)] leading-[1.05] font-bold [font-stretch:87.5%]">
                  {open.course.replace(LAB, "")}
                </h3>
              </div>
              <button
                type="button"
                onClick={close}
                aria-label={t.close}
                className="-mt-2 -mr-2 flex size-11 shrink-0 items-center justify-center transition-colors duration-(--dur-fast) hover:text-brass"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
            </header>

            {course && <p className="mt-6 font-serif text-[1.125rem] leading-[1.55] text-cream">{course.summary}</p>}

            <dl className="mt-6 grid gap-x-6 gap-y-3 border-y border-seam py-5 sm:grid-cols-3">
              {[
                [t.when, `${open.day} · ${open.time}`],
                [t.room, open.room],
                [t.instructor, open.instructor],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="type-timecode text-cream-muted">{label}</dt>
                  <dd className="mt-1.5 text-[0.9375rem]">{value}</dd>
                </div>
              ))}
            </dl>

            {course?.sections.map((section) => (
              <section key={section.heading} className="mt-8">
                <h4 className="type-heading text-[clamp(1.125rem,2.4vw,1.375rem)]">{section.heading}</h4>
                <p className="mt-3 max-w-[60ch] text-cream-muted">{section.text}</p>
                <p className="type-timecode mt-5 text-cream-muted">{t.topics}</p>
                <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2">
                  {section.topics.map((topic) => (
                    <li key={topic} className="flex items-baseline gap-3">
                      <span aria-hidden="true" className="size-1.5 shrink-0 translate-y-[-0.15em] bg-bordo" />
                      {topic}
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            {course?.projects && (
              <Link
                href={projectsHref}
                className="group type-label mt-10 inline-flex min-h-11 items-center gap-3 border border-brass/70 bg-bordo px-6 py-4 text-cream transition-colors duration-(--dur-fast) hover:bg-bordo-deep"
              >
                {t.projectsLink}
                <ArrowRight
                  aria-hidden="true"
                  className="size-4 transition-transform duration-(--dur-fast) group-hover:translate-x-1 motion-reduce:transition-none"
                />
              </Link>
            )}
          </motion.article>
        )}
      </dialog>
    </>
  );
}
