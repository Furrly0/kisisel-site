/** DESIGN.md hareket token'ları (saniye). CSS karşılıkları app/globals.css içinde. */
export const ease = {
  credit: [0.16, 1, 0.3, 1],
  cut: [0.7, 0, 0.2, 1],
} as const;

export const duration = {
  fast: 0.18,
  base: 0.6,
  scene: 1.1,
  reduced: 0.2,
} as const;

export const stagger = 0.06;
