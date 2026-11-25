import { upper, type Locale } from "@/lib/i18n";

type SceneSlateProps = {
  locale: Locale;
  sceneLabel: string;
  number: number;
  title: string;
};

/** Sahne künyesi: "SAHNE 03 — PROJELER". Her <section> başında kullanılır. */
export function SceneSlate({ locale, sceneLabel, number, title }: SceneSlateProps) {
  return (
    <p className="type-timecode text-cream-muted">
      {upper(sceneLabel, locale)} {String(number).padStart(2, "0")} — {upper(title, locale)}
    </p>
  );
}
