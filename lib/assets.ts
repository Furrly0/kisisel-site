import { existsSync } from "node:fs";
import { join } from "node:path";

/** Build sırasında /public altında dosya var mı? Yoksa placeholder çerçeve gösterilir. */
export function publicAssetExists(src: string): boolean {
  return existsSync(join(process.cwd(), "public", src));
}

type GallerySource = { id: string; src: string; title: string; alt: string; caption: string; optional: boolean };

/** Galeri karesi: dosya yoksa `src` null olur ve "KARE BEKLENİYOR" çerçevesi çizilir. */
export type GalleryFrame = { id: string; src: string | null; title: string; alt: string; caption: string };

/**
 * `public/images/galeri/` içeriğini build anında okur. Fotoğraf eklenip `npm run build` alındığında kare kendiliğinden
 * dolar. `includeOptional: false` ise opsiyonel kareler yalnızca dosya varsa listelenir.
 */
export function resolveGallery(items: GallerySource[], { includeOptional = true } = {}): GalleryFrame[] {
  return items
    .map((item) => ({ ...item, exists: publicAssetExists(item.src) }))
    .filter((item) => includeOptional || !item.optional || item.exists)
    .map(({ id, src, title, alt, caption, exists }) => ({ id, title, alt, caption, src: exists ? src : null }));
}
