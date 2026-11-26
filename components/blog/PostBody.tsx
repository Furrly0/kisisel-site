import { RichText } from "@/components/about/RichText";
import { pad2, parseBody, type Post } from "@/lib/blog";
import { upper, type Locale } from "@/lib/i18n";

type Props = { post: Post; locale: Locale; figureLabel: string; abbr: Record<string, string> };

/**
 * Okuma modu gövdesi (DESIGN.md › Okuma Kuralı): Source Serif 4, ~65ch kolon, Archivo ve hareket yok.
 * Ekran görüntüleri kolondan taşarak 90ch'e kadar genişler.
 */
export function PostBody({ post, locale, figureLabel, abbr }: Props) {
  const blocks = parseBody(post.body);
  const firstParagraph = blocks.findIndex((block) => block.kind === "p");

  return (
    <div className="type-reading mx-auto max-w-[65ch] text-cream">
      {blocks.map((block, i) => {
        switch (block.kind) {
          case "p":
            return (
              <p
                key={i}
                className={`mt-[1.2em] first:mt-0 ${i === firstParagraph ? "first-letter:float-left first-letter:mt-[0.12em] first-letter:mr-3 first-letter:font-serif first-letter:text-[3.4em] first-letter:leading-[0.8] first-letter:font-semibold first-letter:text-bordo" : ""}`}
              >
                <RichText text={block.text} abbr={abbr} />
              </p>
            );
          case "h2":
            return (
              <h2 key={i} id={block.id} className="mt-[2.4em] font-serif text-[1.625rem] leading-[1.2] font-semibold md:text-[1.875rem]">
                {block.text}
              </h2>
            );
          case "quote":
            return (
              <blockquote
                key={i}
                className="my-[1.8em] border-l-2 border-bordo py-1 pl-6 font-serif text-[clamp(1.5rem,3.2vw,2.125rem)] leading-[1.25] tracking-[-0.01em] md:pl-8"
              >
                <p>{block.text}</p>
              </blockquote>
            );
          case "ul":
            return (
              <ul key={i} className="mt-[1.2em] space-y-[0.6em]">
                {block.items.map((item, j) => (
                  <li key={j} className="relative pl-7">
                    <span aria-hidden="true" className="absolute top-[0.85em] left-0 h-px w-3.5 bg-cream-muted" />
                    <RichText text={item} abbr={abbr} />
                  </li>
                ))}
              </ul>
            );
          case "ol":
            return (
              <ol key={i} className="mt-[1.2em] space-y-[0.6em]">
                {block.items.map((item, j) => (
                  <li key={j} className="grid grid-cols-[2.5rem_1fr]">
                    <span aria-hidden="true" className="type-timecode pt-[0.55em] text-cream-muted">
                      {pad2(j + 1)}
                    </span>
                    <span>
                      <RichText text={item} abbr={abbr} />
                    </span>
                  </li>
                ))}
              </ol>
            );
          case "code":
            return (
              <div key={i} className="mt-[1.6em] border border-seam bg-velvet">
                <p className="type-timecode border-b border-seam px-5 py-3 text-cream-muted">{upper(block.lang, "en")}</p>
                <pre className="overflow-x-auto p-5 font-mono text-[0.875rem] leading-[1.75] md:px-6">
                  <code>{block.code}</code>
                </pre>
              </div>
            );
          case "figure": {
            const shot = post.screenshots[block.index];
            if (!shot) return null;
            return (
              <figure
                key={i}
                className="relative left-1/2 my-[2.4em] w-[min(90ch,calc(100vw-2*clamp(16px,4vw,64px)))] -translate-x-1/2"
              >
                <a href={shot.src} target="_blank" rel="noopener" className="block border border-seam bg-velvet">
                  {/* eslint-disable-next-line @next/next/no-img-element -- statik SVG, optimizasyon gerekmez */}
                  <img
                    src={shot.src}
                    alt={shot.alt}
                    width={1600}
                    height={900}
                    loading="lazy"
                    decoding="async"
                    className="block aspect-video h-auto w-full"
                  />
                </a>
                <figcaption className="mt-4 flex gap-4 font-body text-[0.9375rem] leading-normal text-cream-muted">
                  <span className="type-timecode shrink-0 pt-[0.3em] text-cream">
                    {upper(figureLabel, locale)} {pad2(block.index + 1)}
                  </span>
                  <span>{shot.caption}</span>
                </figcaption>
              </figure>
            );
          }
        }
      })}
    </div>
  );
}
