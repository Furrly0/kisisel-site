/**
 * Blog yazılarındaki 6 açıklayıcı görseli TR ve EN olarak SVG üretir:
 * public/images/blog/{tr,en}/*.svg. Çalıştır: `node scripts/blog-figures.mjs`
 * Görseller temsilidir; gerçek ekran görüntüsü aynı adla konarak değiştirilebilir.
 */
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const C = {
  velvet: "#0D0A0B",
  wine: "#171113",
  seam: "#2D2024",
  cream: "#F3ECE6",
  muted: "#A6969A",
  bordo: "#B8293D",
  brass: "#C9A46C",
  ok: "#34D399",
};
const MONO = "'JetBrains Mono', 'Cascadia Mono', Consolas, 'Courier New', monospace";
const SANS = "'Hanken Grotesk', 'Segoe UI', 'Helvetica Neue', Arial, sans-serif";
const DISP = "'Archivo Narrow', 'Arial Narrow', 'Roboto Condensed', 'Segoe UI', sans-serif";

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function t(x, y, text, { size = 24, fill = C.cream, font = SANS, weight = 400, anchor = "start", ls = 0 } = {}) {
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" letter-spacing="${ls}">${esc(text)}</text>`;
}

/** Çok renkli satır: [[metin, renk], ...] */
function spans(x, y, parts, { size = 26, font = MONO } = {}) {
  const inner = parts.map(([text, fill]) => `<tspan fill="${fill}">${esc(text)}</tspan>`).join("");
  return `<text x="${x}" y="${y}" font-family="${font}" font-size="${size}" xml:space="preserve">${inner}</text>`;
}

const rect = (x, y, w, h, { fill = "none", stroke = "none", sw = 1, dash = "" } = {}) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;

const line = (x1, y1, x2, y2, { stroke = C.seam, sw = 1, dash = "" } = {}) =>
  `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`;

/** Ok: polyline + uç. Son iki noktanın yönüne göre uç çizilir. */
function arrow(points, { stroke = C.brass, sw = 2, dash = "" } = {}) {
  const [x1, y1] = points.at(-2);
  const [x2, y2] = points.at(-1);
  const angle = Math.atan2(y2 - y1, x2 - x1);
  const head = (a) => `${x2 - 14 * Math.cos(angle + a)},${y2 - 14 * Math.sin(angle + a)}`;
  return [
    `<polyline points="${points.map((p) => p.join(",")).join(" ")}" fill="none" stroke="${stroke}" stroke-width="${sw}"${dash ? ` stroke-dasharray="${dash}"` : ""}/>`,
    `<polyline points="${head(0.45)} ${x2},${y2} ${head(-0.45)}" fill="none" stroke="${stroke}" stroke-width="${sw}"/>`,
  ].join("");
}

/** 35mm çerçeve: köşe işaretleri + alt künye. */
function frame(n, label, footer, inner) {
  const m = 24;
  const k = 26;
  const corners = [
    [m, m, 1, 1],
    [1600 - m, m, -1, 1],
    [m, 900 - m, 1, -1],
    [1600 - m, 900 - m, -1, -1],
  ]
    .map(([x, y, dx, dy]) => `<polyline points="${x},${y + dy * k} ${x},${y} ${x + dx * k},${y}" fill="none" stroke="${C.brass}" stroke-width="2"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1600 900" width="1600" height="900">
${rect(0, 0, 1600, 900, { fill: C.velvet })}
${corners}
${inner}
${t(80, 866, `FIG ${String(n).padStart(2, "0")} — ${label}`, { size: 18, fill: C.muted, font: MONO, ls: 1 })}
${t(1520, 866, footer, { size: 18, fill: C.muted, font: MONO, anchor: "end", ls: 1 })}
</svg>
`;
}

/** Uygulama penceresi: üst başlık çubuğu + ayırıcı. */
function windowBox(title, right, { rightFill = C.muted } = {}) {
  return [
    rect(80, 70, 1440, 740, { fill: C.wine, stroke: C.seam }),
    t(120, 120, title, { size: 26, weight: 600 }),
    t(1480, 120, right, { size: 20, fill: rightFill, font: MONO, anchor: "end", ls: 1 }),
    line(80, 152, 1520, 152),
  ].join("\n");
}

// ---------- Şekiller ----------

function terminal(L) {
  const x0 = 124;
  const rows = [
    spans(x0, 220, [["> ", C.brass], ["claude", C.cream]]),
    spans(x0, 264, [[L.loaded, C.muted]]),
    spans(x0, 340, [["> ", C.brass], [L.prompt, C.cream]]),
  ];
  const steps = [
    ["Read", "DESIGN.md · PRODUCT.md · content/tr.json", ""],
    ["Plan", L.plan, ""],
    ["Write", "app/[lang]/blog/[slug]/page.tsx", "+182"],
    ["Edit", "content/tr.json", "+64"],
    ["Bash", "npm run typecheck && npm run build", ""],
  ];
  steps.forEach(([verb, arg, diff], i) => {
    const y = 416 + i * 48;
    rows.push(`<rect x="${x0}" y="${y - 16}" width="12" height="12" fill="${C.bordo}"/>`);
    rows.push(t(x0 + 34, y, verb, { size: 26, font: MONO, weight: 600 }));
    rows.push(spans(x0 + 160, y, [[arg, C.muted], [diff ? `  ${diff}` : "", C.ok]]));
  });
  rows.push(spans(x0 + 34, 672, [["✓ ", C.ok], [L.done, C.ok]]));
  rows.push(spans(x0, 752, [["> ", C.brass]]));
  rows.push(rect(x0 + 34, 728, 15, 30, { fill: C.brass }));
  return frame(1, L.label, L.footer, [windowBox("claude-code — ~/kisisel-site", L.session, { rightFill: C.brass }), ...rows].join("\n"));
}

function workflow(L) {
  const W = 420;
  const H = 230;
  const cols = [110, 590, 1070];
  const pos = [
    [cols[0], 90],
    [cols[1], 90],
    [cols[2], 90],
    [cols[2], 470],
    [cols[1], 470],
    [cols[0], 470],
  ];
  const nodes = L.nodes
    .map(([title, a, b], i) => {
      const [x, y] = pos[i];
      const hot = i === 2;
      return [
        rect(x, y, W, H, { fill: C.wine, stroke: hot ? C.brass : C.seam }),
        hot ? rect(x, y, 6, H, { fill: C.bordo }) : "",
        t(x + 34, y + 54, String(i + 1).padStart(2, "0"), { size: 22, fill: C.brass, font: MONO, ls: 1 }),
        t(x + 34, y + 120, title, { size: 42, font: DISP, weight: 700 }),
        t(x + 34, y + 164, a, { size: 24, fill: C.muted }),
        t(x + 34, y + 198, b, { size: 24, fill: C.muted }),
      ].join("");
    })
    .join("\n");
  const cy1 = 90 + H / 2;
  const cy2 = 470 + H / 2;
  const arrows = [
    arrow([[110 + W + 8, cy1], [590 - 8, cy1]]),
    arrow([[590 + W + 8, cy1], [1070 - 8, cy1]]),
    arrow([[1280, 90 + H + 8], [1280, 470 - 8]]),
    arrow([[1070 - 8, cy2], [590 + W + 8, cy2]]),
    arrow([[590 - 8, cy2], [110 + W + 8, cy2]]),
    arrow([[800, 470 - 8], [800, 400], [1200, 400], [1200, 90 + H + 8]], { dash: "8 8", sw: 1.5 }),
  ].join("\n");
  const loop = t(1000, 388, L.loop, { size: 20, fill: C.brass, font: MONO, anchor: "middle", ls: 1 });
  return frame(2, L.label, L.footer, [nodes, arrows, loop].join("\n"));
}

function audience(L) {
  const out = [windowBox(L.title, L.illustrative)];
  out.push(t(120, 206, L.segKicker, { size: 20, fill: C.muted, font: MONO, ls: 1 }));
  L.segments.forEach(([name, desc, ratio, level, high], i) => {
    const y = 262 + i * 106;
    out.push(t(120, y, name, { size: 27, weight: 600 }));
    out.push(t(120, y + 32, desc, { size: 21, fill: C.muted }));
    out.push(rect(120, y + 52, 640, 4, { fill: C.seam }));
    out.push(rect(120, y + 52, Math.round(640 * ratio), 4, { fill: C.bordo }));
    out.push(t(940, y + 4, level, { size: 20, fill: high ? C.brass : C.muted, font: MONO, anchor: "end", ls: 1 }));
  });
  out.push(line(1000, 176, 1000, 786));
  const rx = 1044;
  out.push(t(rx, 206, L.sigKicker, { size: 20, fill: C.muted, font: MONO, ls: 1 }));
  ["ViewContent", "AddToCart", "Purchase", "Lead"].forEach((ev, i) => {
    const y = 258 + i * 50;
    out.push(t(rx, y, ev, { size: 24, font: MONO }));
    out.push(t(1480, y, i < 3 ? "✓" : "—", { size: 24, fill: i < 3 ? C.ok : C.muted, font: MONO, anchor: "end" }));
    out.push(line(rx, y + 18, 1480, y + 18));
  });
  out.push(t(rx, 486, L.advKicker, { size: 20, fill: C.muted, font: MONO, ls: 1 }));
  out.push(rect(rx, 506, 64, 30, { stroke: C.brass, sw: 2 }));
  out.push(rect(rx + 38, 511, 21, 20, { fill: C.brass }));
  out.push(t(rx + 86, 530, L.on, { size: 22, font: MONO, weight: 600 }));
  out.push(t(rx, 596, L.suggest, { size: 25, weight: 600 }));
  out.push(t(rx, 630, L.suggestNote, { size: 21, fill: C.muted }));
  out.push(t(rx, 702, L.srcKicker, { size: 20, fill: C.muted, font: MONO, ls: 1 }));
  out.push(t(rx, 738, L.src, { size: 21, fill: C.cream }));
  return frame(3, L.label, L.footer, out.join("\n"));
}

function abTest(L) {
  const out = [windowBox(L.title, L.illustrative)];
  const metricMax = [2, 5, 100];
  L.variants.forEach((v, col) => {
    const x = col === 0 ? 120 : 840;
    const win = col === 1;
    if (win) out.push(rect(x - 20, 176, 680, 3, { fill: C.bordo }));
    out.push(t(x, 222, v.label, { size: 21, fill: win ? C.cream : C.muted, font: MONO, ls: 1 }));
    if (win) {
      out.push(rect(x + 500, 196, 140, 36, { stroke: C.brass, sw: 1.5 }));
      out.push(t(x + 570, 221, L.winner, { size: 18, fill: C.brass, font: MONO, anchor: "middle", ls: 1 }));
    }
    // Kreatif maketi (4:5)
    const my = 256;
    out.push(rect(x, my, 240, 300, { fill: C.velvet, stroke: C.seam }));
    out.push(`<circle cx="${x + 120}" cy="${my + 112}" r="56" fill="none" stroke="${C.brass}" stroke-width="2"/>`);
    out.push(`<circle cx="${x + 120}" cy="${my + 112}" r="22" fill="${win ? C.bordo : C.seam}"/>`);
    out.push(t(x + 20, my + 222, v.head[0], { size: 19, weight: 600 }));
    out.push(t(x + 20, my + 248, v.head[1], { size: 19, weight: 600 }));
    out.push(rect(x + 20, my + 268, 90, 14, { fill: C.bordo }));
    // Metrikler
    v.metrics.forEach(([value, raw], i) => {
      const y = my + 24 + i * 104;
      const mx = x + 280;
      out.push(t(mx, y, L.metricNames[i], { size: 21, fill: C.muted }));
      out.push(t(mx, y + 44, value, { size: 34, font: MONO, weight: 600, fill: win ? C.cream : C.muted }));
      out.push(rect(mx, y + 62, 340, 4, { fill: C.seam }));
      out.push(rect(mx, y + 62, Math.round((340 * raw) / metricMax[i]), 4, { fill: win ? C.bordo : C.muted }));
    });
  });
  out.push(line(780, 190, 780, 600));
  out.push(line(120, 630, 1480, 630));
  out.push(t(120, 680, L.setupKicker, { size: 20, fill: C.brass, font: MONO, ls: 1 }));
  out.push(t(120, 720, L.setup[0], { size: 23 }));
  out.push(t(120, 758, L.setup[1], { size: 23, fill: C.muted }));
  return frame(4, L.label, L.footer, out.join("\n"));
}

function flow(L) {
  const out = [t(100, 84, L.heading, { size: 22, fill: C.muted, font: MONO, ls: 1 })];
  const node = (x, y, w, h, kicker, title, sub, hot = false) =>
    [
      rect(x, y, w, h, { fill: C.wine, stroke: hot ? C.brass : C.seam }),
      hot ? rect(x, y, 6, h, { fill: C.bordo }) : "",
      t(x + 30, y + 46, kicker, { size: 19, fill: C.brass, font: MONO, ls: 1 }),
      t(x + 30, y + 100, title, { size: 36, font: DISP, weight: 700 }),
      t(x + 30, y + 140, sub, { size: 22, fill: C.muted }),
    ].join("");
  out.push(node(100, 250, 300, 200, L.n1[0], L.n1[1], L.n1[2]));
  out.push(node(480, 250, 300, 200, L.n2[0], L.n2[1], L.n2[2], true));
  out.push(`<polygon points="980,240 1090,350 980,460 870,350" fill="${C.wine}" stroke="${C.brass}" stroke-width="1.5"/>`);
  out.push(t(980, 316, L.condKicker, { size: 16, fill: C.brass, font: MONO, anchor: "middle", ls: 1 }));
  out.push(t(980, 366, L.cond, { size: 26, weight: 600, anchor: "middle" }));
  out.push(node(1180, 120, 330, 160, L.yesNode[0], L.yesNode[1], L.yesNode[2]));
  out.push(node(1180, 480, 330, 160, L.noNode[0], L.noNode[1], L.noNode[2]));
  out.push(arrow([[408, 350], [472, 350]]));
  out.push(arrow([[788, 350], [862, 350]]));
  out.push(arrow([[980, 232], [980, 200], [1172, 200]]));
  out.push(arrow([[980, 468], [980, 560], [1172, 560]]));
  out.push(t(1000, 188, L.yes, { size: 19, fill: C.muted, font: MONO, ls: 1 }));
  out.push(t(1000, 548, L.no, { size: 19, fill: C.muted, font: MONO, ls: 1 }));
  out.push(rect(100, 690, 1410, 96, { stroke: C.seam }));
  out.push(rect(100, 690, 6, 96, { fill: C.bordo }));
  out.push(t(136, 732, L.humanKicker, { size: 19, fill: C.brass, font: MONO, ls: 1 }));
  out.push(t(136, 766, L.human, { size: 24 }));
  return frame(5, L.label, L.footer, out.join("\n"));
}

function day(L) {
  const out = [windowBox(L.title, L.date)];
  out.push(line(220, 196, 220, 776));
  L.entries.forEach(([time, title, sub, tag, needsYou], i) => {
    const y = 226 + i * 116;
    out.push(t(190, y, time, { size: 26, fill: C.brass, font: MONO, anchor: "end" }));
    out.push(rect(214, y - 17, 12, 12, { fill: C.bordo }));
    out.push(t(262, y, title, { size: 29, weight: 600 }));
    out.push(t(262, y + 38, sub, { size: 22, fill: C.muted }));
    const w = tag.length * 13 + 36;
    out.push(rect(1480 - w, y - 26, w, 36, { stroke: needsYou ? C.brass : C.seam, sw: 1.5 }));
    out.push(t(1480 - w / 2, y - 1, tag, { size: 18, fill: needsYou ? C.brass : C.muted, font: MONO, anchor: "middle", ls: 1 }));
    if (i < L.entries.length - 1) out.push(line(262, y + 72, 1480, y + 72));
  });
  return frame(6, L.label, L.footer, out.join("\n"));
}

// ---------- Metinler ----------

const L = {
  tr: {
    footer: "TEMSİLİ ARAYÜZ · FURKAN ALTAY",
    terminal: {
      label: "CLAUDE CODE OTURUMU",
      session: "● oturum açık",
      loaded: "  CLAUDE.md okundu · skill'ler hazır",
      prompt: "DESIGN.md'deki okuma kuralına uy, blog detay sayfasını yap",
      plan: "rota · içerik · görseller · SEO",
      done: "Derleme başarılı — tüm sayfalar statik üretildi",
    },
    workflow: {
      label: "FİKİRDEN YAYINA İŞ AKIŞI",
      loop: "GERİ BİLDİRİM",
      nodes: [
        ["FİKİR", "Ne yapılacak, kim için,", "neden?"],
        ["PRODUCT.md", "Kullanıcılar, amaç,", "zorunlu sayfalar"],
        ["DESIGN.md", "Renk, tipografi,", "hareket ve yasaklar"],
        ["SKILL'LER", "impeccable ·", "ui-ux-pro-max"],
        ["KOD + KONTROL", "Claude Code yazar,", "typecheck · build"],
        ["YAYIN", "Statik çıktı: /out", "Formspree formu"],
      ],
    },
    audience: {
      label: "HEDEF KİTLE ANALİZİ",
      title: "Hedef kitle analizi",
      illustrative: "TEMSİLİ VERİ",
      segKicker: "KİTLE SEGMENTLERİ · UYUM",
      segments: [
        ["Yeni taşınan öğrenciler", "ev eşyası, uygun fiyat, hızlı teslimat", 0.86, "YÜKSEK", true],
        ["Spor salonu düzenlileri", "beslenme, ekipman, sabah rutini", 0.72, "YÜKSEK", true],
        ["Hediye arayanlar", "özel günler, son dakika alışverişi", 0.52, "ORTA", false],
        ["Fiyat karşılaştıranlar", "kupon, kampanya, ücretsiz kargo", 0.38, "ORTA", false],
        ["Geniş kitle", "sinyalsiz, yalnızca demografik", 0.16, "DÜŞÜK", false],
      ],
      sigKicker: "SİNYALLER · PIXEL + CAPI",
      advKicker: "ADVANTAGE+ KİTLE",
      on: "AÇIK",
      suggest: "Yaş 18–34 · Antalya +40 km",
      suggestNote: "kesin sınır değil, başlangıç önerisi",
      srcKicker: "AÇI KAYNAĞI",
      src: "Yorumlar + SSS → dil modeli analizi",
    },
    abTest: {
      label: "A/B TESTİ · KREATİF KARŞILAŞTIRMA",
      title: "A/B testi · Kreatif karşılaştırma",
      illustrative: "TEMSİLİ VERİ",
      winner: "KAZANAN",
      metricNames: ["Tıklama oranı (CTR)", "Tıklama başına maliyet", "Dönüşüm başına maliyet"],
      variants: [
        { label: "A — SORUN ODAKLI", head: ["Sabah yine mi", "geç kaldın?"], metrics: [["%1,2", 1.2], ["₺4,80", 4.8], ["₺96", 96]] },
        { label: "B — SONUÇ ODAKLI", head: ["10 dakikada", "hazırsın."], metrics: [["%1,9", 1.9], ["₺3,10", 3.1], ["₺61", 61]] },
      ],
      setupKicker: "TEST AYARI",
      setup: [
        "Değişken: yalnızca görsel · Kitle: rastgele %50 / %50 · Süre: 7 gün",
        "Başarı ölçütü baştan seçildi: dönüşüm başına maliyet",
      ],
    },
    flow: {
      label: "TETİKLEYİCİ → YAPAY ZEKÂ → EYLEM",
      heading: "OTOMASYON AKIŞI · GELEN KUTUSU",
      n1: ["01 · TETİKLEYİCİ", "Yeni e-posta", "Gmail gelen kutusu"],
      n2: ["02 · YAPAY ZEKÂ", "Özetle + etiketle", "fatura · randevu · reklam"],
      condKicker: "03 · KOŞUL",
      cond: "Acil mi?",
      yes: "EVET",
      no: "HAYIR",
      yesNode: ["04A · EYLEM", "Telefona bildirim", "tek satırlık özetle, anında"],
      noNode: ["04B · EYLEM", "Günlük özete ekle", "sabah 07:30 mesajında"],
      humanKicker: "İNSAN ONAYI",
      human: "Para gönderen, müşteriye yazan ya da veri silen adımlarda son onay kullanıcıda.",
    },
    day: {
      label: "HAZIR SİSTEMLERLE BİR GÜN",
      title: "Hazır yapay zekâ sistemleri · bir gün",
      date: "PAZARTESİ",
      entries: [
        ["07:30", "Sabah brifingi", "Takvim, hava durumu ve önemli e-postaların özeti tek mesajda", "OTOMATİK", false],
        ["10:00", "Ders ve toplantı notları", "Kayıt yazıya dökülür, yapılacaklar görev listesine eklenir", "OTOMATİK", false],
        ["13:00", "Fiş ve faturalar", "Fotoğraftan tarih, işletme ve tutar harcama tablosuna yazılır", "OTOMATİK", false],
        ["17:00", "Müşteri soruları", "Gelen mesajlara taslak yanıt hazırlanır, gönderim bekler", "ONAY İSTER", true],
        ["21:00", "Haftalık plan", "Açık kalan görevler ertesi günlere önerilerek dağıtılır", "ÖNERİ", false],
      ],
    },
  },
  en: {
    footer: "ILLUSTRATIVE UI · FURKAN ALTAY",
    terminal: {
      label: "A CLAUDE CODE SESSION",
      session: "● session active",
      loaded: "  CLAUDE.md loaded · skills available",
      prompt: "Follow the reading rule in DESIGN.md, build the blog post page",
      plan: "route · content · figures · SEO",
      done: "Build passed — every page exported statically",
    },
    workflow: {
      label: "IDEA-TO-LAUNCH WORKFLOW",
      loop: "FEEDBACK",
      nodes: [
        ["IDEA", "What is it, who is it", "for, and why?"],
        ["PRODUCT.md", "Users, purpose,", "required pages"],
        ["DESIGN.md", "Color, typography,", "motion and bans"],
        ["SKILLS", "impeccable ·", "ui-ux-pro-max"],
        ["CODE + CHECK", "Claude Code writes,", "typecheck · build"],
        ["LAUNCH", "Static output: /out", "Formspree form"],
      ],
    },
    audience: {
      label: "AUDIENCE ANALYSIS",
      title: "Audience analysis",
      illustrative: "ILLUSTRATIVE DATA",
      segKicker: "AUDIENCE SEGMENTS · FIT",
      segments: [
        ["Students who just moved", "home goods, low prices, fast delivery", 0.86, "HIGH", true],
        ["Gym regulars", "nutrition, equipment, morning routine", 0.72, "HIGH", true],
        ["Gift shoppers", "special days, last-minute buying", 0.52, "MEDIUM", false],
        ["Price comparers", "coupons, promotions, free shipping", 0.38, "MEDIUM", false],
        ["Broad audience", "no signal, demographics only", 0.16, "LOW", false],
      ],
      sigKicker: "SIGNALS · PIXEL + CAPI",
      advKicker: "ADVANTAGE+ AUDIENCE",
      on: "ON",
      suggest: "Age 18–34 · Antalya +40 km",
      suggestNote: "a starting suggestion, not a hard limit",
      srcKicker: "WHERE THE ANGLES CAME FROM",
      src: "Reviews + FAQ → language model analysis",
    },
    abTest: {
      label: "A/B TEST · CREATIVE COMPARISON",
      title: "A/B test · Creative comparison",
      illustrative: "ILLUSTRATIVE DATA",
      winner: "WINNER",
      metricNames: ["Click-through rate (CTR)", "Cost per click", "Cost per conversion"],
      variants: [
        { label: "A — PROBLEM-LED", head: ["Late again", "this morning?"], metrics: [["1.2%", 1.2], ["₺4.80", 4.8], ["₺96", 96]] },
        { label: "B — OUTCOME-LED", head: ["Ready in", "10 minutes."], metrics: [["1.9%", 1.9], ["₺3.10", 3.1], ["₺61", 61]] },
      ],
      setupKicker: "TEST SETUP",
      setup: [
        "Variable: image only · Audience: random 50% / 50% · Duration: 7 days",
        "Success metric chosen up front: cost per conversion",
      ],
    },
    flow: {
      label: "TRIGGER → AI → ACTION",
      heading: "AUTOMATION FLOW · INBOX",
      n1: ["01 · TRIGGER", "New email", "Gmail inbox"],
      n2: ["02 · AI STEP", "Summarize + tag", "invoice · booking · promo"],
      condKicker: "03 · IF",
      cond: "Urgent?",
      yes: "YES",
      no: "NO",
      yesNode: ["04A · ACTION", "Phone alert", "one-line summary, right away"],
      noNode: ["04B · ACTION", "Add to daily digest", "in the 07:30 briefing"],
      humanKicker: "HUMAN APPROVAL",
      human: "Steps that send money, message a customer or delete data wait for the user's final OK.",
    },
    day: {
      label: "A DAY WITH READY-MADE SYSTEMS",
      title: "Ready-made AI systems · one day",
      date: "MONDAY",
      entries: [
        ["07:30", "Morning briefing", "Calendar, weather and a digest of important email in one message", "AUTOMATIC", false],
        ["10:00", "Class and meeting notes", "The recording is transcribed, to-dos go into the task list", "AUTOMATIC", false],
        ["13:00", "Receipts and invoices", "Date, vendor and amount are read from a photo into a spreadsheet", "AUTOMATIC", false],
        ["17:00", "Customer questions", "Draft replies are prepared and wait to be sent", "NEEDS OK", true],
        ["21:00", "Weekly plan", "Open tasks are suggested for the coming days", "SUGGESTION", false],
      ],
    },
  },
};

const figures = [
  ["web-gelistirme-1", terminal, "terminal"],
  ["web-gelistirme-2", workflow, "workflow"],
  ["meta-reklam-1", audience, "audience"],
  ["meta-reklam-2", abTest, "abTest"],
  ["otomasyon-1", flow, "flow"],
  ["otomasyon-2", day, "day"],
];

const root = join(import.meta.dirname, "..", "public", "images", "blog");
for (const lang of ["tr", "en"]) {
  const dir = join(root, lang);
  await mkdir(dir, { recursive: true });
  for (const [name, draw, key] of figures) {
    await writeFile(join(dir, `${name}.svg`), draw({ ...L[lang][key], footer: L[lang].footer }));
  }
}
console.log("blog-figures: 12 SVG yazıldı.");
