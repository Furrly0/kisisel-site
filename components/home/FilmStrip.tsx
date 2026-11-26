import Image from "next/image";
import Link from "next/link";
import { isPortrait, type FrameRatio } from "@/lib/frame-ratio";
import { FramePlaceholder } from "./FramePlaceholder";

export type StripFrame = { id: string; src: string | null; title: string; alt: string; ratio: FrameRatio };

type Props = {
  frames: StripFrame[];
  /** Her kare Galeri sayfasına gider. */
  href: string;
  pendingLabel: string;
};

/** Film şeridinin delikleri (perforasyon): sert duraklı tekrar deseni, gradient değil. */
const sprockets =
  "h-5 bg-[repeating-linear-gradient(90deg,transparent_0_10px,var(--color-velvet)_10px_22px,transparent_22px_32px)] bg-[length:32px_10px] bg-center bg-repeat-x";

/**
 * Kontakt baskı stilinde 4 büyük 35mm kare: içerik genişliğini tam doldurur (1 → 2 → 4 sütun) ve sabit durur;
 * kaydırmaya bağlı kayma/parallax/giriş animasyonu yok. Her kare 4:5; dikeylerde baş kesilmesin diye üstten,
 * yatay karede (komik-kucukluk) yüz ortalansın diye %68 yatay odakla hizalı. Kare + başlık Galeri'ye bağlanır.
 */
export function FilmStrip({ frames, href, pendingLabel }: Props) {
  return (
    <div className="frame">
      <ol className="grid w-full grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {frames.map((frame) => (
          <li key={frame.id}>
            <Link href={href} className="group block bg-seam outline-offset-4">
              <div className={sprockets} aria-hidden="true" />
              <figure className="px-3">
                <div className="relative aspect-[4/5] overflow-hidden bg-velvet">
                  {frame.src ? (
                    <Image
                      src={frame.src}
                      alt={frame.alt}
                      fill
                      sizes="(min-width: 64rem) 22vw, (min-width: 40rem) 46vw, 92vw"
                      className={`object-cover transition-transform duration-(--dur-scene) ease-credit group-hover:scale-[1.035] motion-reduce:transition-none motion-reduce:group-hover:scale-100 ${
                        isPortrait(frame.ratio) ? "object-top" : "object-[68%_50%]"
                      }`}
                    />
                  ) : (
                    <FramePlaceholder alt={frame.alt} label={pendingLabel} />
                  )}
                </div>
                <figcaption className="py-3">
                  <span className="type-label text-cream transition-colors duration-(--dur-fast) group-hover:text-brass">
                    {frame.title}
                  </span>
                </figcaption>
              </figure>
              <div className={sprockets} aria-hidden="true" />
            </Link>
          </li>
        ))}
      </ol>
    </div>
  );
}
