import { Fragment } from "react";

type Props = { text: string; abbr: Record<string, string> };

/**
 * Düz metni anlamlı HTML'e çevirir: `ters tırnak` içi <code>, sözlükteki kısaltmalar
 * (AI, HTML, CSS, SEO, GEO, TBMYO) <abbr title="…">. Hook kullanmaz; sunucuda da istemcide de çalışır.
 */
export function RichText({ text, abbr }: Props) {
  const keys = Object.keys(abbr);
  const abbrPattern = keys.length ? new RegExp(`\\b(${keys.join("|")})\\b`, "g") : null;

  return text.split(/(`[^`]+`)/).map((part, index) => {
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code key={index} className="bg-wine px-1.5 py-0.5 font-mono text-[0.86em] text-cream">
          {part.slice(1, -1)}
        </code>
      );
    }
    if (!abbrPattern) return <Fragment key={index}>{part}</Fragment>;
    return (
      <Fragment key={index}>
        {part.split(abbrPattern).map((chunk, j) =>
          j % 2 === 1 ? (
            <abbr
              key={j}
              title={abbr[chunk]}
              className="cursor-help decoration-cream-muted decoration-dotted underline-offset-4"
            >
              {chunk}
            </abbr>
          ) : (
            chunk
          ),
        )}
      </Fragment>
    );
  });
}
