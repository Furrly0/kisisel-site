/** Karenin gerçek yönüne göre çerçeve oranı (dikey 3:4 / 4:5, yatay 4:3). */
export type FrameRatio = "3:4" | "4:5" | "4:3";

/** Tailwind sınıfları statik kalsın diye oran → sınıf eşlemesi. */
export const RATIO_CLASS: Record<FrameRatio, string> = {
  "3:4": "aspect-[3/4]",
  "4:5": "aspect-[4/5]",
  "4:3": "aspect-[4/3]",
};

/** Bilinmeyen oran gelirse güvenli varsayılan: dikey 4:5. */
export const toRatio = (value: string): FrameRatio => (value in RATIO_CLASS ? (value as FrameRatio) : "4:5");

/** Dikey karelerde baş/yüz kesilmesin: üstten hizalı. */
export const isPortrait = (ratio: FrameRatio) => ratio !== "4:3";
