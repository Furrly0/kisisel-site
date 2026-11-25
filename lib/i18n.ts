import en from "@/content/en.json";
import tr from "@/content/tr.json";

export const locales = ["tr", "en"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "tr";

/** tr.json referans şemadır; en.json eksik anahtar bırakırsa build hata verir. */
export type Dictionary = typeof tr;
const dictionaries: Record<Locale, Dictionary> = { tr, en };

export function isLocale(value: string): value is Locale {
  return (locales as readonly string[]).includes(value);
}

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

/** Büyük harf CSS yerine burada üretilir: "İletişim" -> "İLETİŞİM". */
export function upper(text: string, locale: Locale): string {
  return text.toLocaleUpperCase(locale === "tr" ? "tr-TR" : "en-US");
}
