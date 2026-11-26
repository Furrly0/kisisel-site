/** Yayın adresi: Vercel/özel alan adı için `NEXT_PUBLIC_SITE_URL` ile değiştirilir. Sonda `/` olmadan tutulur. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://furkanaltay.vercel.app").replace(/\/+$/, "");

/** `/tr/blog/` gibi kök-göreli yolu tam URL'ye çevirir; zaten tam URL ise dokunmaz. */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//.test(path)) return path;
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
