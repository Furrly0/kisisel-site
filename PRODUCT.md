# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Next.js (App Router) + TypeScript + Tailwind CSS + Framer Motion + Lucide Icons. Statik çıktı: `output: 'export'`, `images: { unoptimized: true }`. Dil rotaları `/tr` ve `/en`, header'da dil değiştirici. İletişim formu Formspree (backend ve admin paneli yok). Metinler `/content/tr.json` + `/content/en.json`, görseller `/public/images/` (WebP, <300KB).

## Users

1. **Birincil: Ders hocası** (Öğr. Gör. Dr. Erokan Canbazoğlu, MBIL 113 Web Tasarımının Temelleri). Vize projesini değerlendirirken siteyi masaüstünde ve telefonda gezer. Yönergedeki her zorunlu öğeyi (sayfalar, HTML etiketleri, tablo, listeler, meta, TR/EN, responsive) arar. Asıl puan kriteri **görsel olarak etkileyici olması**.
2. **İkincil: Potansiyel danışan veya işveren.** Furkan'ın yapay zekâ, web tasarımı ve dijital pazarlama tarafındaki yetkinliğini ve vizyonunu görmek ister.

## Product Purpose

Furkan Altay'ı tanıtan, iki dilli (TR/EN) kişisel web sitesi. Vize notunun %30'u bu projeden gelir (vize tarihi: 26.10.2026). Başarılı sayılması için yönergedeki tüm zorunlu öğeleri eksiksiz karşılaması ve jenerik şablon hissi vermeyen, sinematik, yüksek işçilikli özel bir tasarıma sahip olması gerekir.

## Positioning

Site, yapay zekâ ile geliştirme yaptığını anlatan birinin sitesi. Şablon değil, AI destekli özel tasarımın kendisi bir kanıt. Hakkımda'daki sinematik **Vizyon perdesi** sahnesi ve "Bir ağaç dikmek için en iyi zaman…" alıntısı kimliğin merkezinde.

## Operating Context

- Teslim: `Öğrenci_No-WEB.zip` olarak paketlenir, uzantısı `.PDF` yapılıp Microsoft Teams'e yüklenir (≤300MB).
- Ek teslimler: tüm sayfaların ekran görüntülerini içeren `ÖğrenciNo-Öğrenci Ad Soyad.docx` rapor + sayfaları gezen YouTube tanıtım videosu.
- Yayın opsiyonel: Namecheap domain + DigitalOcean hosting (GitHub Student Pack).

## Capabilities and Constraints

**Sayfalar (TR + EN):**
- **Anasayfa:** Hakkımda yazısından bir bölüm, projelerin kısa tanıtımları, galeriden örnek fotoğraflar.
- **Hakkımda:** Vesikalık fotoğraf (`vesikalik.webp`), özgeçmiş, ders programı `<table>`, ilgi alanları `<ul>`, yetenekler `<ol>` + yüzde görselleştirme. `abbr` (AI, HTML, CSS, SEO, GEO, TBMYO), `code`, `pre` (kısa örnek kod/otomasyon akışı), `blockquote` (ağaç alıntısı) zorunlu. "Ben Kimim / Vizyonum / İlgi Alanlarım / Yeteneklerim" bölümleri arasında etkileşimli geçiş.
- **Projeler:** MBIL 105 Grafik Animasyon I çalışmaları (6 adet), görsel + kısa açıklama.
- **Blog:** En az 3 IT yazısı, her yazıda en az 2 ekran görüntüsü + açıklama.
- **Galeri:** Fotoğraflar + kısa açıklamalar.
- **İletişim:** Adres, telefon, Formspree iletişim formu (Ad Soyad, E-posta, Konu, Mesaj + doğrulama + başarı/hata bildirimi).

**Teknik zorunluluklar:** Mobile-first (375 / 768 / 1280px). Her sayfada `generateMetadata` ile TR ve EN ayrı `title` + `description`. SEO + GEO uyumu. Semantik HTML. Her görselde `alt`. `prefers-reduced-motion` desteği. 60fps hedefi.

**Vizyon perdesi sahnesi (Hakkımda, zorunlu imza etkileşimi):**
1. "Vizyonumu Keşfet" butonu (veya bölüme odaklanma) → tam ekran perde iki yana açılır, sahneye sinematik zoom-in yapılır.
2. Üstte serif alıntı: "Bir ağaç dikmek için en iyi zaman 20 yıl önceydi. İkinci en iyi zaman ise şimdi." (EN: "The best time to plant a tree was 20 years ago. The second best time is now."). Altta vizyon metni.
3. İlk çıkış denemesinde (Çık / ESC / dışarı tıklama) sahne zoom-out olur, stilize bir el alıntıyı yakalayıp merkeze büyütür ("Şimdi başla"). Altında "Çıkmak için tekrar tıkla / ESC" ipucu görünür.
4. İkinci çıkış komutunda perde kapanır ve sayfaya dönülür.

**Açık slotlar:** Proje 4 (Smart Object) ve Proje 5 (Image Stack) "Yapım Aşamasında". Görseller henüz yok, hazır slot olarak tasarlanacak. Galeride `calisma-ekrani.webp` ve `tasarim-sureci.webp` opsiyonel.

## Brand Commitments

- **Ad:** Furkan Altay. **Öğrenci No:** 20261129006.
- **Kurum:** Akdeniz Üniversitesi, Teknik Bilimler Meslek Yüksekokulu (TBMYO), Bilgisayar Programcılığı 1. sınıf.
- **Unvan:** TR "Bilgisayar Programcılığı Öğrencisi · Yapay Zekâ & Web Tasarımı" / EN "Computer Programming Student · AI & Web Design".
- **Brief'te sabitlenen renkler:** Koyu tema (derin antrasit / gece laciverti `#0A0D14`–`#111827`) + kobalt / elektrik mavi (`#2563EB` / `#38BDF8`) + kırık beyaz metin (`#F3F4F6`).
- **Anti-AI-slop (bağlayıcı):** Mor-pembe neon gradient, her yerde blur glassmorphism, jenerik SaaS hero yasak.
- **Seçilen görsel yön:** "Jenerik" (film açılış jeneriği) ana dünya + blog yazılarında sakin editoryal okuma disiplini. Ayrıntılar DESIGN.md'de.

## Evidence on Hand

**Ben Kimim:** Akdeniz Üniversitesi TBMYO Bilgisayar Programcılığı 1. sınıf öğrencisi. Yapay zekâ destekli geliştirme, modern web tasarımı, görsel üretim ve dijital pazarlama otomasyonları üzerine çalışıyor.

**Vizyon:** Danışanlara yapay zekâyı günlük hayatlarının her alanına entegre edip gündelik işlerini kolaylaştırmak. Bunun yanında, profesyonel hayatlarında yapay zekâyı etkili kullanan başarılı iş insanlarına uzanan yolu göstermek ya da bu adımları atlayıp hazır sistemleri anlayarak hemen kullanabilecekleri çözümler geliştirmek.

**İlgi alanları (`<ul>`):** AI-assisted coding · Modern web tasarımı & interaktif arayüzler · Adobe Photoshop & görsel düzenleme · Yapay zekâyı günlük ve profesyonel hayatta etkili kullanma · AI temelli sosyal medya reklamcılığı & Meta reklamları · Otomasyon sistemleri.

**Yetenekler (`<ol>` + yüzde):**
1. Yapay Zekâ Araçları & Prompt Mühendisliği — %90
2. Web Tasarımı (HTML / CSS / Next.js) — %80
3. Adobe Photoshop & Grafik Düzenleme — %80
4. Meta Reklamları & Dijital Pazarlama — %75
5. Programlamanın Temelleri & Algoritma — %70
6. Veri Tabanı Temelleri (SQL) — %65

**Haftalık ders programı:**

| Gün | Saat | Kod | Ders | Derslik | Öğretim Elemanı |
|---|---|---|---|---|---|
| Pazartesi | 13:30–15:20 | MBIL 101 | Programlamanın Temelleri | 303 | Öğr. Gör. Hasan Özalp |
| Pazartesi | 15:30–17:20 | MBIL 101 | Programlamanın Temelleri (Lab) | Lab L23 | Öğr. Gör. Hasan Özalp |
| Salı | 08:30–10:20 | TDB 101 | Türk Dili I | Sanal Sınıf TDB 18 | Öğr. Gör. Talha Tunç |
| Salı | 13:30–15:20 | ATA 101 | Atatürk İlkeleri ve İnkılap Tarihi I | Uzaktan Eğitim | Öğr. Gör. Dr. Koray Ergün |
| Salı | 15:30–17:20 | YBD 121 | İngilizce I | Uzaktan Eğitim | Öğr. Gör. Bengü Şahin Kimyon |
| Çarşamba | 08:30–10:20 | MYO 123 | Fizik I | Z05 | Öğr. Gör. Dr. Reyhan Özaydın Özkara |
| Çarşamba | 10:30–12:20 | MYO 131 | Temel Matematik | Z03 | Prof. Dr. Harun Barış Çolakoğlu |
| Çarşamba | 13:30–15:20 | MBIL 103 | Veri Tabanı I | 303 | Öğr. Gör. Hasan Özalp |
| Çarşamba | 15:30–17:20 | MBIL 103 | Veri Tabanı I (Lab) | Lab L23 | Öğr. Gör. Hasan Özalp |
| Perşembe | 08:30–10:20 | MBIL 105 | Grafik Animasyon I (Lab) | Lab L23 | Öğr. Gör. Dr. Erokan Canbazoğlu |
| Perşembe | 10:30–12:20 | MBIL 105 | Grafik Animasyon I | 303 | Öğr. Gör. Dr. Erokan Canbazoğlu |
| Perşembe | 13:30–14:20 | MBIL 113 | Web Tasarımının Temelleri | 303 | Öğr. Gör. Dr. Erokan Canbazoğlu |
| Perşembe | 14:30–15:20 | MBIL 113 | Web Tasarımının Temelleri (Lab) | Lab L23 | Öğr. Gör. Dr. Erokan Canbazoğlu |
| Cuma | 13:30–14:20 | MBIL 111 | Ofis Yazılımları | 303 | Öğr. Gör. Hasan Özalp |
| Cuma | 14:30–15:20 | MBIL 111 | Ofis Yazılımları (Lab) | Lab L23 | Öğr. Gör. Hasan Özalp |

**Projeler (MBIL 105 — Grafik Animasyon I):**
1. **History Brush:** Photoshop History Brush ile fotoğraf restorasyonu ve bölgesel efekt. Before/After sürgüsü (`proje1-oncesi`, `proje1-sonrasi`). Tamamlandı.
2. **Ürün Tanıtımı:** Ticari ürün odaklı kompozisyon, ışıklandırma ve tipografi. Tamamlandı.
3. **Karakalem Renklendirme:** S/B karakalemin katman ve karışım modlarıyla dijital renklendirilmesi. Tamamlandı.
4. **Smart Object:** Akıllı nesnelerle kayıpsız düzenleme ve mockup. Yapım aşamasında (slot).
5. **Image Stack:** Çoklu katmanla gürültü azaltma / hareket efekti. Yapım aşamasında (slot).
6. **Web Arayüzü Hazırlama:** Modern web sitesi UI konsept tasarımı. Tamamlandı.

**Blog (TR & EN, her biri ≥2 ekran görüntüsü):**
1. Yapay Zekâ Destekli Web Geliştirme: Fikirden Yayına (Claude Code, skill'ler, modern iş akışı)
2. Yapay Zekâ ile Sosyal Medya & Meta Reklamcılığında Yeni Dönem (hedefleme, görsel üretimi, kampanya optimizasyonu)
3. Yapay Zekânın Günlük Hayatımıza Etkisi ve Otomasyon Sistemleri

**Galeri:** `mezuniyet.webp` (lise mezuniyeti, takım elbise: yeni dönemin başlangıcı) · `antalya.webp` (üniversite şehri Antalya manzarası) · `gym.webp` (spor ve disiplin). Opsiyonel: `calisma-ekrani.webp`, `tasarim-sureci.webp`.

**İletişim:** Akdeniz Üniversitesi Teknik Bilimler MYO, Dumlupınar Bulvarı, 07058 Kampüs, Konyaaltı / Antalya, Türkiye · +90 (242) 310 67 00 (TBMYO hattı) · E-posta: `iletisim@furkanaltay.dev` (yer tutucu, kullanıcı değiştirecek).

**Uydurulmayacaklar:** Referans, müşteri, ödül, istatistik, iş deneyimi. Bunların hiçbiri brief'te yok. Eksik görseller "yapım aşamasında" slotu olarak kalır, sahte görselle doldurulmaz.

## Product Principles

1. **Yönerge eksiksiz, sonra etki.** Her zorunlu öğe (etiket, tablo, liste, meta, TR/EN) gerçekten var ve doğru çalışıyor. Sinematik katman bunların üstüne kurulur, yerine geçmez.
2. **Site, iddianın kanıtı.** "AI ile özel tasarım yapıyorum" sözünü sitenin işçiliği kanıtlar. Jenerik his projeyi çürütür.
3. **Vizyon sahnesi kalbin kendisi.** Sitedeki en akılda kalıcı an perde sahnesidir. Diğer sayfalar ona hazırlar.
4. **İki dil eşit.** EN çeviri değil, eşdeğer içerik. Meta, alt metin ve form mesajları dahil.
5. **Hareket erişilebilir.** Her efektin reduced-motion karşılığı var. İçerik animasyonsuz da tam okunur.

## Accessibility & Inclusion

WCAG 2.2 AA kontrast (gövde metni ≥4.5:1). Klavye ile tam gezinme: Vizyon sahnesi ESC ve odak tuzağıyla çalışır, kapandığında odak tetikleyiciye döner. `prefers-reduced-motion` desteği zorunlu. Her görselde anlamlı `alt` (TR/EN). `lang` her rotada doğru (`tr` / `en`). Türkçe karakterler (ğ, ş, ı, İ, ç, ö, ü) tüm fontlarda desteklenir.
