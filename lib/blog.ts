import { getDictionary, type Locale } from "./i18n";
import { pageHref } from "./routes";

export type Post = ReturnType<typeof getPosts>[number];

/** Blok sözdizimi (content/*.json → body): "## başlık", "> alıntı", "- madde", "1. madde", "```dil\nkod", "[figure N]", düz paragraf. */
export type Block =
  | { kind: "p"; text: string }
  | { kind: "h2"; text: string; id: string }
  | { kind: "quote"; text: string }
  | { kind: "ul"; items: string[] }
  | { kind: "ol"; items: string[] }
  | { kind: "code"; lang: string; code: string }
  | { kind: "figure"; index: number };

/** Slug'lar iki dilde aynıdır; dil değiştirici yazının diğer dildeki sayfasına geçer. */
export function getPosts(locale: Locale) {
  return getDictionary(locale).blog.posts;
}

export function getPost(locale: Locale, slug: string) {
  const posts = getPosts(locale);
  const index = posts.findIndex((post) => post.slug === slug);
  if (index === -1) return null;
  return { post: posts[index], index, prev: posts[index - 1] ?? null, next: posts[index + 1] ?? null, total: posts.length };
}

export function postHref(locale: Locale, slug: string): string {
  return pageHref(locale, `blog/${slug}`);
}

const slugify = (text: string) =>
  text
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export function parseBody(body: string[]): Block[] {
  const blocks: Block[] = [];
  for (const raw of body) {
    const last = blocks.at(-1);
    if (raw.startsWith("```")) {
      const [first, ...rest] = raw.split("\n");
      blocks.push({ kind: "code", lang: first.slice(3).trim(), code: rest.join("\n").replace(/\n?```$/, "") });
    } else if (raw.startsWith("## ")) {
      const text = raw.slice(3);
      blocks.push({ kind: "h2", text, id: slugify(text) });
    } else if (raw.startsWith("> ")) {
      blocks.push({ kind: "quote", text: raw.slice(2) });
    } else if (raw.startsWith("- ")) {
      if (last?.kind === "ul") last.items.push(raw.slice(2));
      else blocks.push({ kind: "ul", items: [raw.slice(2)] });
    } else if (/^\d+\.\s/.test(raw)) {
      const item = raw.replace(/^\d+\.\s/, "");
      if (last?.kind === "ol") last.items.push(item);
      else blocks.push({ kind: "ol", items: [item] });
    } else if (/^\[figure \d+\]$/.test(raw)) {
      blocks.push({ kind: "figure", index: Number(raw.match(/\d+/)![0]) - 1 });
    } else {
      blocks.push({ kind: "p", text: raw });
    }
  }
  return blocks;
}

export function wordCount(post: Post): number {
  return post.body
    .filter((block) => !block.startsWith("[figure"))
    .join(" ")
    .split(/\s+/)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}

/** ~200 kelime/dakika; her görsel için +10 sn. */
export function readingMinutes(post: Post): number {
  return Math.max(1, Math.round(wordCount(post) / 200 + post.screenshots.length / 6));
}

export function formatDate(iso: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale === "tr" ? "tr-TR" : "en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${iso}T00:00:00Z`));
}

export const pad2 = (n: number) => String(n).padStart(2, "0");
