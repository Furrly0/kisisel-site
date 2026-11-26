/**
 * Vizyon sahnesi ↔ gezinme köprüsü. Header linkleri ve Hakkımda sekmeleri bu öznitelikle işaretlenir
 * (değer: sahne ipucunda görünen hedef adı). Vizyon okunurken bu öğelere tıklama 1. çıkışa çevrilir.
 */
export const NAV_TARGET_ATTR = "data-sahne-hedef";
/** Sahne bir gezinmeyi yakaladığında yayınlanır: Header mobil menüyü kapatır. */
export const NAV_CAUGHT_EVENT = "sahne:yakalandi";
