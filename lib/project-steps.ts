import { existsSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { upper, type Locale } from "./i18n";

/**
 * Bir proje aşaması. `src` null ise görsel henüz yok → istemci ESKİZ / ARA AŞAMA / FİNAL önizlemesi çizer.
 * look: plain = görsel olduğu gibi · sketch = S/B eskiz filtresi · mid = yarı renkli ara aşama filtresi.
 */
export type StageStep = { src: string | null; alt: string; look: "plain" | "sketch" | "mid" };

type ProjectSource = { images: { src: string; alt: string }[]; stages?: number };

const DIR = join(process.cwd(), "public", "images", "projeler");
const RANK: Record<string, number> = { "1": 0, oncesi: 0, giris: 0, "2": 1, gelisme: 1, ara: 1, "3": 2, sonrasi: 2, sonuc: 2 };

/** Build sırasında bir kez okunur: projeler klasöründeki görsel dosyaları. */
const files = existsSync(DIR) ? readdirSync(DIR).filter((name) => /\.(webp|avif|png|jpe?g)$/i.test(name)) : [];

/**
 * `public/images/projeler/` içinde `projeN`, `projeN-1/2/3` veya `projeN-oncesi/gelisme/sonrasi` (giris/sonuc) dosyalarını
 * tarar ve 2 ya da 3 aşamayı otomatik algılar:
 * - 2+ dosya → gerçek aşamalar (en fazla 3)
 * - 1 dosya → aynı görselin eskiz → (ara) → final filtreleri; aşama sayısı içerikteki `stages` (varsayılan 2)
 * - 0 dosya → `stages` kadar ESKİZ → ARA AŞAMA → FİNAL önizlemesi; dosya konup build alınınca kendiliğinden dolar
 */
export function resolveProjectSteps(number: number, project: ProjectSource): StageStep[] {
  const pattern = new RegExp(`^proje${number}(?:-(1|2|3|oncesi|giris|gelisme|ara|sonrasi|sonuc))?\\.[a-z]+$`, "i");
  const altFor = (src: string) => project.images.find((image) => image.src === src)?.alt ?? project.images.at(-1)?.alt ?? "";
  const fallbackAlt = project.images.at(-1)?.alt ?? "";

  const found = files
    .map((name) => ({ name, match: name.match(pattern) }))
    .filter((entry): entry is { name: string; match: RegExpMatchArray } => entry.match !== null)
    .map(({ name, match }) => ({ src: `/images/projeler/${name}`, rank: match[1] ? RANK[match[1].toLowerCase()] : 3 }))
    .sort((a, b) => a.rank - b.rank)
    // Aynı aşama için birden çok uzantı varsa ilki yeter
    .filter((entry, index, list) => index === 0 || list[index - 1].rank !== entry.rank)
    .slice(0, 3);

  const count = project.stages === 3 ? 3 : 2;

  if (found.length >= 2) return found.map(({ src }) => ({ src, alt: altFor(src), look: "plain" }));
  if (found.length === 1) {
    const { src } = found[0];
    const alt = altFor(src);
    return count === 3
      ? [{ src, alt, look: "sketch" }, { src, alt, look: "mid" }, { src, alt, look: "plain" }]
      : [{ src, alt, look: "sketch" }, { src, alt, look: "plain" }];
  }
  return Array.from({ length: count }, () => ({ src: null, alt: fallbackAlt, look: "plain" as const }));
}

type StageNameSource = { steps2: string[]; steps3: string[]; slotPhases2: string[]; slotPhases3: string[] };

/** Aşama adlarını künye stilinde (yerel büyük harf) hazırlar: istemciye hazır StepNames. */
export function stepNames(stage: StageNameSource, locale: Locale) {
  const caps = (list: string[]) => list.map((item) => upper(item, locale));
  return {
    steps2: caps(stage.steps2),
    steps3: caps(stage.steps3),
    slotPhases2: caps(stage.slotPhases2),
    slotPhases3: caps(stage.slotPhases3),
  };
}
