---
name: Furkan Altay — Jenerik
description: Film açılış jeneriği gibi akan, kobalt projektör ışığıyla kesilen koyu sinematik kişisel site; blogda sakin editoryal okuma.
colors:
  night-ink: "#0A0D14"
  night-raised: "#111827"
  night-line: "#1F2937"
  bone: "#F3F4F6"
  bone-muted: "#9CA3AF"
  cobalt: "#2563EB"
  cobalt-deep: "#1D4ED8"
  electric: "#38BDF8"
  signal-error: "#F87171"
  signal-ok: "#34D399"
typography:
  display-xl:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "clamp(3.5rem, 14vw, 13rem)"
    fontWeight: 800
    lineHeight: 0.86
    letterSpacing: "-0.02em"
  display-lg:
    fontFamily: "Archivo, 'Arial Narrow', sans-serif"
    fontSize: "clamp(2.5rem, 8vw, 6.5rem)"
    fontWeight: 700
    lineHeight: 0.92
    letterSpacing: "-0.015em"
  heading:
    fontFamily: "Archivo, sans-serif"
    fontSize: "clamp(1.5rem, 3vw, 2.25rem)"
    fontWeight: 600
    lineHeight: 1.1
    letterSpacing: "-0.01em"
  body:
    fontFamily: "'Hanken Grotesk', system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 400
    lineHeight: 1.6
    letterSpacing: "0em"
  label:
    fontFamily: "'Hanken Grotesk', system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
    lineHeight: 1.2
    letterSpacing: "0.08em"
  timecode:
    fontFamily: "'JetBrains Mono', ui-monospace, monospace"
    fontSize: "0.75rem"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "0.04em"
  reading:
    fontFamily: "'Source Serif 4', Georgia, serif"
    fontSize: "1.1875rem"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "0em"
  quote:
    fontFamily: "'Source Serif 4', Georgia, serif"
    fontSize: "clamp(1.75rem, 4.5vw, 3.75rem)"
    fontWeight: 400
    lineHeight: 1.15
    letterSpacing: "-0.01em"
rounded:
  none: "0px"
  sm: "2px"
  full: "9999px"
spacing:
  2xs: "4px"
  xs: "8px"
  sm: "16px"
  md: "24px"
  lg: "48px"
  xl: "96px"
  2xl: "160px"
components:
  button-primary:
    backgroundColor: "{colors.cobalt}"
    textColor: "{colors.bone}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "18px 28px"
  button-primary-hover:
    backgroundColor: "{colors.cobalt-deep}"
  button-ghost:
    backgroundColor: "transparent"
    textColor: "{colors.bone}"
    typography: "{typography.label}"
    rounded: "{rounded.none}"
    padding: "18px 0px"
  scene-slate:
    textColor: "{colors.bone-muted}"
    typography: "{typography.timecode}"
  input-field:
    backgroundColor: "transparent"
    textColor: "{colors.bone}"
    typography: "{typography.body}"
    rounded: "{rounded.none}"
    padding: "14px 0px"
  skill-track:
    backgroundColor: "{colors.night-line}"
    height: "2px"
  skill-fill:
    backgroundColor: "{colors.cobalt}"
    height: "2px"
---

# Design System: Furkan Altay — "Jenerik"

## Overview

**Kuzey yıldızı: Site bir filmin açılış jeneriği gibi oynar.** Her sayfa numaralı **sahnelerden** oluşur. Tipografi oyuncudur: dev, sıkışık Archivo harfleri scroll'la genişler. Kobalt projektör ışığıdır: ekranı yatay kesen **düz, keskin şeritler**. Asla parıltı ya da ışıma değildir. Bölümler arası geçişler film kurgusundaki gibi **sert kesmedir**.

İki register var:
- **Sahne (ana dünya):** Anasayfa, Hakkımda, Projeler, Galeri, İletişim, blog indeksi. Sinematik, cesur, hareketli.
- **Okuma (blog yazıları):** Işıklar kısılır. Tek kolon, Source Serif 4, sakin ritim. Jenerik dili sadece yazı başlığında (sahne numarası + Archivo başlık) ve sonunda ("SON" kartı) görünür.

**Reddedilenler:** Mor-pembe gradient, blur glassmorphism kartlar, neon glow, yuvarlak köşeli SaaS kart ızgarası, ortalanmış "Merhaba, ben…" hero, emoji ikon, her yere serpiştirilmiş hover efektleri.

## Colors

Strateji **Committed**. Zemin gece mürekkebidir, kobalt ise bölge sahiplenen tam genişlik şeritlerde %15–25 alan kaplar. Brief'te sabitlenen değerler kullanılır.

### Primary
- **cobalt `#2563EB`:** Projektör şeridi, birincil buton, yetenek dolgusu, aktif nav çizgisi, perde iç astarı. Üzerinde sadece `bone` metin kullanılır (5.2:1). `night-ink` üzerinde **gövde metni olarak kullanılmaz** (3.8:1); sadece ≥24px başlık ve dolgu olarak.
- **cobalt-deep `#1D4ED8`:** Hover/pressed durumu.

### Secondary
- **electric `#38BDF8`:** Sadece etkileşim sinyali: metin linkleri, odak halkası, zaman kodunun çalışan karesi. `night-ink` üzerinde 9:1. Asla dolgu ya da gradient olarak kullanılmaz.

### Neutral
- **night-ink `#0A0D14`:** Ana zemin.
- **night-raised `#111827`:** Okuma modu zemini, tablo zebra satırı, form alanı odağı.
- **night-line `#1F2937`:** 1px ayırıcılar, yetenek izi.
- **bone `#F3F4F6`:** Birincil metin (17.6:1).
- **bone-muted `#9CA3AF`:** İkincil metin, sahne künyesi, alt yazılar (7.6:1).

### Named Rules
- **Projektör Kuralı:** Kobalt bir ışık huzmesidir. Kenarı keskin, gradient yok, glow yok, blur yok. Şerit ya tam genişliktir ya hiç yoktur.
- **Tek Sinyal Kuralı:** `electric` sadece "buraya tıklanır / burası odakta" anlamına gelir.
- Gradient yalnızca bir yerde serbesttir: Vizyon perdesinin kumaş gölgelemesinde, `night-ink`→`#05070B` (aynı ton, mavi yok).

## Typography

Tüm fontlar Google Fonts'tan `latin-ext` alt kümesiyle yüklenir: ğ, Ğ, ş, Ş, ı, İ, ç, ö, ü tam desteklenir. `next/font/google` ile `subsets: ['latin', 'latin-ext']` ve `display: 'swap'` kullanılır.

| Rol | Font | Neden |
|---|---|---|
| Display / başlık | **Archivo** (değişken: `wght` 100–900, `wdth` 62–125) | Genişlik ekseni scroll'a bağlanıp jenerik harfleri "nefes aldırılır". Sıkışık kesimi film afişi sesi verir. |
| Gövde / UI | **Hanken Grotesk** (değişken `wght`) | Sıcak, okunaklı grotesk. Archivo ile çatışmaz. |
| Zaman kodu / künye | **JetBrains Mono** | Sadece sahne künyesi ve scroll zaman kodu. Başka yerde etiket olarak kullanılmaz. |
| Okuma / alıntı | **Source Serif 4** (değişken, optik boyut) | Blog gövdesi, Vizyon alıntısı, `blockquote`. |

### Hierarchy
- **display-xl:** Sadece sahne açılış başlığı (anasayfada isim, sayfa başlıkları). `wdth` 62'den başlar ve scroll ile 100'e açılır. Mobilde `wdth` 75'te sabit kalır.
- **display-lg:** Bölüm başlıkları ("SAHNE 03 / PROJELER").
- **heading:** Proje adı, yazı alt başlıkları, kart başlıkları.
- **body:** UI ve kısa metinler, max 62ch.
- **label:** Buton ve nav. Büyük harf, `0.08em` aralık. Türkçe büyük harf için CSS `text-transform` yerine içerik `toLocaleUpperCase('tr')` ile hazırlanır ("İLETİŞİM", "IŞIK").
- **timecode:** `00:01:24:12` biçimi, tabular rakam.
- **reading:** Blog gövdesi, 68ch kolon, paragraf arası 1.2em.
- **quote:** Vizyon alıntısı ve `blockquote`. İtalik değil, dik kesim. Vurgu boyutla verilir.

### Named Rules
- **Oyuncu Kuralı:** Bir ekranda yalnızca bir `display-xl` bulunur.
- **Okuma Kuralı:** Blog yazısı gövdesinde Archivo yok, hareket yok (sadece ilk girişte bir kez fade).

## Layout

- **Kırılımlar (mobile-first):** taban 375px · `md` 768px · `xl` 1280px. Max içerik 1440px, kenar boşluğu `clamp(16px, 4vw, 64px)`.
- **Grid:** Mobilde 4, tablette 8, masaüstünde 12 kolon, 24px oluk. Sahne başlıkları sola dayalı ve asimetrik. Ortalanmış hero yok.
- **Sahne yapısı:** Her bölüm `<section>` içinde başlar. Sol üstte künye (`SAHNE 02 — HAKKIMDA`, timecode font), altında display başlık, sonra içerik. Bölümler arası boşluk `2xl` (masaüstü) / `xl` (mobil).
- **Projektör şeridi:** Tam genişlikte (`100vw`), 8–40vh yüksekliğinde kobalt bant. Bölümleri ayırır ve üzerinde tek satır dev metin taşıyabilir.
- **Zaman kodu:** Masaüstünde sağ altta sabit (`position: fixed`), scroll ilerlemesini `SS:DD:SN:KR` olarak sayar. Mobilde header'a gömülür.
- **Okuma modu:** Tek kolon, 68ch, ortalı. Ekran görüntüleri kolondan taşarak 90ch'e kadar genişler, altlarında `figcaption` bulunur.

## Elevation & Depth

Gölge yok, blur yok. Derinlik üç yolla kurulur: **katman** (şerit içeriğin önünden geçer), **ölçek** (zoom-in/out) ve **ton** (`night-ink` → `night-raised`). Tek istisna vesikalık kartıdır: hover'da en fazla 6° 3D tilt ve fareyi izleyen yumuşak bir `bone` ışık lekesi (%8 opaklık, blur değil radial). Reduced-motion'da kapalıdır.

## Shapes

Köşeler **keskin** (`0px`). Çerçeve, şerit, buton ve görsel köşeli. `rounded.full` sadece dil değiştiricideki aktif nokta ve form durum ikonu için. Görseller 1px `night-line` çerçeveli, film karesi oranlarında (16:9, 2.39:1, 4:5 portre).

## Motion

Framer Motion. Tek bir hareket dili: **jenerik + kurgu kesmesi**.

| Token | Değer | Kullanım |
|---|---|---|
| `ease-credit` | `cubic-bezier(0.16, 1, 0.3, 1)` | Metin girişleri, ölçek |
| `ease-cut` | `cubic-bezier(0.7, 0, 0.2, 1)` | Clip-path silinmeleri, perde |
| `dur-fast` | 180ms | Hover, odak |
| `dur-base` | 600ms | Reveal |
| `dur-scene` | 1100ms | Perde, sahne geçişi |
| `stagger` | 60ms | Satır/kelime dizilimi |

- **Jenerik girişi:** Başlıklar satır maskesinin altından yukarı kayarak girer (`y: 100%` → `0`). Sadece `transform` ve `opacity` animasyonu yapılır.
- **Kurgu kesmesi:** Projektör şeridi ve görseller `clip-path: inset()` ile soldan sağa silinerek açılır.
- **Nefes alan başlık:** Archivo `wdth` değeri `useScroll` ile 62→100 aralığında değişir (sadece masaüstü).
- **Film şeridi:** Galeri masaüstünde sabitlenip yatay kayar. Mobilde dikey ve scroll-snap'lidir.
- **Sayfa geçişi:** Kısa siyah kare kesmesi (120ms).
- **Yasak:** Bounce/elastic, sürekli dönen veya yüzen öğeler, parallax'ı her bölüme yaymak.
- **`prefers-reduced-motion`:** Tüm transform/clip animasyonları 200ms opaklığa düşer. Genişlik ekseni sabit kalır. Film şeridi dikey olur. Perde anında açılıp kapanır (kesme gibi).

## Components

### Buttons
- **Birincil:** Kobalt dolgu, köşesiz, büyük harf label, sağda Lucide `ArrowRight`. Hover'da ok 4px kayar, zemin `cobalt-deep` olur.
- **Ghost / metin linki:** Alt çizgi `electric` 1px, hover'da çizgi kalınlaşır (2px). Min dokunma alanı 44×44.
- Odak: 2px `electric` outline, 3px offset. Hiçbir yerde kaldırılmaz.

### Navigation
- Header sabit, `night-ink` %92 opak (blur yok). Solda "FURKAN ALTAY" (Archivo, `wdth` 75), sağda 6 link + dil değiştirici `TR / EN`. Aktif sayfanın altında 2px kobalt çizgi bulunur.
- Mobilde menü tam ekran perde olarak açılır: linkler display-lg boyutunda, jenerik gibi alt alta dizilir.

### Scene Slate (künye)
`SAHNE 03 — PROJELER · 00:02:10` biçiminde, timecode font, `bone-muted` renk. Her `<section>` başında yer alır.

### Proje sahnesi
Her proje tam genişlikte bir sahnedir: sol künye (`PROJE 01 / 06`), dev başlık, kısa açıklama, durum etiketi. Proje 1'de **Before/After sürgüsü** var: dikey 2px kobalt tutamaç, klavyeyle ←/→ ile kontrol, `role="slider"`. "Yapım aşamasında" slotları çizgili `night-line` boş kare + "ÇEKİM DEVAM EDİYOR" künyesi olarak görünür, sahte görsel kullanılmaz.

### Yetenek göstergesi
`<ol>` satırları: sıra no (timecode), ad, sağda yüzde. Altında 2px iz ve kobalt dolgu, görünüme girince 0'dan değere dolar. Her satırda `aria-valuenow` ile `role="meter"`.

### Ders programı tablosu
Gerçek `<table>` (`caption`, `thead`, `th scope`). Masaüstünde tam tablo, `night-raised` zebra. Mobilde yatay kaydırmalı sarmalayıcı, ilk iki sütun yapışkan. Perşembe MBIL 113 satırı sol kobalt kenarla vurgulanır (bu dersin projesi).

### Inputs / Form
Alt çizgili alanlar (`night-line` → odakta `electric`), etiket her zaman görünür ve alanın üstünde. Hata metni alanın altında, `signal-error` renginde, ikonla. Başarı durumunda form yerine "MESAJ ALINDI" sahne kartı açılır. Formspree.

### Okuma modu (blog yazısı)
Archivo başlık + künye girişi, ardından Source Serif 4 gövde. `figure` + `figcaption` ekran görüntüleri, `pre/code` blokları `night-raised` zemin üzerinde JetBrains Mono ile. Sonda "SON" kartı ve sonraki yazı linki.

### Signature: Vizyon Perdesi
1. **Açılış:** "Vizyonumu Keşfet" butonu tetikler. İki perde paneli (`night-ink` kumaş + kobalt iç astar kenarı) `ease-cut` / `dur-scene` ile yana çekilir. Sahne `scale 1.15 → 1` zoom-in yapar.
2. **Sahne:** Üstte `quote` tipografisiyle ağaç alıntısı (`<blockquote>`), altta vizyon metni (`reading`). Odak sahne içinde tutulur.
3. **Birinci çıkış** (ESC / Çık / dışarı tık): Sahne zoom-out olur. SVG çizgi illüstrasyonu bir el (`bone` kontur, kobalt dolgu yok, line-art) alttan girip alıntıyı kavrar ve merkeze büyütür. "ŞİMDİ BAŞLA" vurgusu belirir. Altında ipucu görünür: "Çıkmak için tekrar tıkla / ESC". `aria-live="polite"` ile duyurulur.
4. **İkinci çıkış:** Perde kapanır, odak tetikleyici butona döner.
5. **Reduced-motion:** Perde anında kesmeyle açılır. El adımı statik vurgu ve ipucu olarak kalır.

## Do's and Don'ts

### Do:
- Her ekranda tek bir dev başlık, bol boşluk ve en fazla bir projektör şeridi kullan.
- Kobaltı geniş, düz alanlarda kullan; `electric`'i sadece etkileşim sinyali olarak tut.
- Görselleri film karesi oranında ve köşesiz göster, her birine anlamlı `alt` yaz (TR/EN).
- Türkçe büyük harfleri `toLocaleUpperCase('tr')` ile üret.
- Her animasyonun reduced-motion karşılığını yaz.

### Don't:
- Mor/pembe, gradient buton, neon glow, `backdrop-filter: blur` kart kullanma.
- Yuvarlak köşeli kart ızgarası, ikon-kutu "özellik" satırları, ortalanmış SaaS hero yapma.
- Blog yazı gövdesine sinematik hareket veya Archivo koyma.
- Kobaltı küçük gövde metni rengi olarak kullanma.
- Eksik proje görsellerini stok görselle doldurma.
- Space Grotesk, Inter, Syne, Playfair gibi varsayılan fontlara dönme.
