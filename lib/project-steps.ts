import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { upper, type Locale } from "./i18n";

/**
 * Bir proje aşaması. `src` null ise görsel henüz yok → istemci ESKİZ / ARA AŞAMA / FİNAL önizlemesi çizer.
 * look: plain = görsel olduğu gibi · sketch = S/B eskiz filtresi · mid = yarı renkli ara aşama filtresi.
 * label: projeye özgü aşama adı (yerel büyük harf), örn. ÖNCESİ / TASARIM 1.
 */
export type StageStep = { src: string | null; alt: string; look: "plain" | "sketch" | "mid"; label: string };

type ProjectSource = { images: { src: string; alt: string }[]; stepCount: number; stepLabels: string[] };

const DIR = join(process.cwd(), "public", "images", "projeler");

/** Dosya son ekinin aşama sırası. 2 aşamada 0 = öncesi, 1 = sonrası; 3 aşamada 0 / 1 / 2. */
const RANK2: Record<string, number> = { "1": 0, oncesi: 0, "2": 1, sonrasi: 1 };
const RANK3: Record<string, Record<string, number>> = {
  base: { "1": 0, "2": 1, "3": 2 },
  "4": { oncesi: 0, tasarim1: 1, tasarim2: 2 },
  "6": { giris: 0, gelisme: 1, sonuc: 2 },
};

/** Build sırasında bir kez okunur: projeler klasöründeki görsel dosyaları. */
const files = existsSync(DIR) ? readdirSync(DIR).filter((name) => /\.(webp|avif|png|jpe?g)$/i.test(name)) : [];

/**
 * Her projenin aşama sayısı içerikteki `stepCount` (2 veya 3) ile sabittir; görseller eklense de değişmez.
 * `public/images/projeler/` taranır:
 * - 2 aşama: `projeN-1/2` veya `projeN-oncesi/sonrasi`
 * - 3 aşama: `projeN-1/2/3` (+ Proje 4: `oncesi/tasarim1/tasarim2`, Proje 6: `giris/gelisme/sonuc`)
 * - tek `projeN` → aynı görselin eskiz → (ara) → final filtreleri
 * - hiç dosya yok (veya eksik aşama) → ESKİZ → (ARA AŞAMA) → FİNAL önizlemesi; dosya konup build alınınca dolar
 */
export function resolveProjectSteps(number: number, project: ProjectSource, locale: Locale): StageStep[] {
  const count = project.stepCount === 3 ? 3 : 2;
  const ranks = count === 3 ? { ...RANK3.base, ...(RANK3[String(number)] ?? {}) } : RANK2;
  const labels = Array.from({ length: count }, (_, i) => upper(project.stepLabels[i] ?? "", locale));
  const altFor = (src: string) => project.images.find((image) => image.src === src)?.alt ?? project.images.at(-1)?.alt ?? "";
  const fallbackAlt = project.images.at(-1)?.alt ?? "";

  const staged: (string | null)[] = Array(count).fill(null);
  let single: string | null = null;
  for (const name of files) {
    const match = name.match(new RegExp(`^proje${number}(?:-([a-z0-9]+))?\.[a-z]+$`, "i"));
    if (!match) continue;
    const src = `/images/projeler/${name}`;
    if (!match[1]) {
      single ??= src;
      continue;
    }
    const rank = ranks[match[1].toLowerCase()];
    if (rank !== undefined) staged[rank] ??= src;
  }

  const real = staged.filter((src) => src !== null).length;
  if (real >= 2 || (real === 1 && !single)) {
    return staged.map((src, i) => ({ src, alt: src ? altFor(src) : fallbackAlt, look: "plain", label: labels[i] }));
  }
  const src = single ?? staged.find((entry) => entry !== null) ?? null;
  if (src) {
    const alt = altFor(src);
    const looks: StageStep["look"][] = count === 3 ? ["sketch", "mid", "plain"] : ["sketch", "plain"];
    return looks.map((look, i) => ({ src, alt, look, label: labels[i] }));
  }
  return labels.map((label) => ({ src: null, alt: fallbackAlt, look: "plain", label }));
}

type StageNameSource = { slotPhases2: string[]; slotPhases3: string[] };

/** Görsel yokken eskiz önizleme etiketleri (yerel büyük harf): istemciye hazır StepNames. */
export function stepNames(stage: StageNameSource, locale: Locale) {
  const caps = (list: string[]) => list.map((item) => upper(item, locale));
  return { slotPhases2: caps(stage.slotPhases2), slotPhases3: caps(stage.slotPhases3) };
}
