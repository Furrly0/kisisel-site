# Proje: Furkan Altay — Kişisel Web Sitesi (Web Tasarımının Temelleri Vize)

## Bilgi Kaynağı (Token Tasarrufu)
- Tüm gereksinimler, ders programı, 6 proje ve kişisel bilgiler NotebookLM'deki "Vize Web Sitesi" not defterinde (https://notebooklm.google.com/notebook/47ec04d4-810f-4b5e-b42f-92c707aee09e).
- Emin olmadığın her konuda önce `notebooklm` MCP'ye sor, asla uydurma.
- Metinler `/content/tr.json` ve `/content/en.json`, görseller `/public/images/` altında tutulacak.

## Teknoloji
- Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion + Lucide Icons
- `next.config`: `output: 'export'` (statik çıktı), `images: { unoptimized: true }`
- Diller: `/tr` ve `/en` rotaları + header'da dil değiştirici.
- İletişim formu: Formspree (backend / admin paneli yok).

## Sayfalar
anasayfa, hakkimda, projeler, blog (+3 IT yazısı), galeri, iletisim

## Tasarım & Kalite Kuralları
- Renk paleti "Siyah Kadife, Bordo & Pirinç": zemin `#0D0A0B`, yüzey `#171113`, çizgi `#2D2024`, metin `#F3ECE6`, ikincil metin `#A6969A`, ana vurgu bordo `#B8293D`, detay antik pirinç `#C9A46C`. Ekranı kaplayan dev düz renk blokları yasak; rafine 35mm sinematik görünüm.
- KESİNLİKLE AI slop olmasın (klişe mor-pembe neon gradient, her yerde glassmorphism, jenerik şablon yasak). Editoryal, sinematik, yüksek işçilikli özel tasarım.
- Scroll yaptıkça pürüzsüz açılan Framer Motion efektleri (`prefers-reduced-motion` destekli).
- Tasarım kararlarında `impeccable` ve `ui-ux-pro-max` skill'lerini kullan.
- Mobile-first (375px, 768px, 1280px).
- Her sayfada `generateMetadata` ile TR ve EN ayrı `title` + `description`. SEO + GEO uyumlu.
- Semantik HTML (`header`, `nav`, `main`, `section`, `article`, `footer`), her görselde `alt` metni, görseller WebP ve <300KB.
- Kısa ve öz cevap ver. Sadece istenen görevi yap, çalışır kodu bozma.
 ## Model ve Alt-Ajan Kuralı
  - Büyük planlama ve karmaşık tasarım kararlarını ana oturumda yap.