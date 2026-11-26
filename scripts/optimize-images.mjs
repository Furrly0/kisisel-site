/**
 * `npm run optimize-images`
 * public/images/ altındaki .jpg/.jpeg/.png dosyalarını aynı adla <300 KB .webp'ye çevirir ve boyut raporu basar.
 * Kaynak dosya, out/ klasörüne kopyalanıp siteyi şişirmesin diye images-src/ altına (aynı klasör yapısıyla) taşınır.
 *
 *   --force   mevcut .webp daha yeni olsa bile yeniden üret
 *   --keep    kaynak dosyayı public/ içinde bırak
 */
import { mkdir, readdir, rename, stat } from "node:fs/promises";
import { dirname, extname, join, relative } from "node:path";

let sharp;
try {
  sharp = (await import("sharp")).default;
} catch {
  console.error("sharp bulunamadı. Önce `npm install` çalıştırın.");
  process.exit(1);
}

const root = join(import.meta.dirname, "..");
const imagesDir = join(root, "public", "images");
const archiveDir = join(root, "images-src");
const LIMIT = 300 * 1024;
const MAX_EDGE = 2400;
const force = process.argv.includes("--force");
const keep = process.argv.includes("--keep");

const kb = (bytes) => `${(bytes / 1024).toFixed(0)} KB`;

async function sources(directory) {
  const entries = await readdir(directory, { withFileTypes: true, recursive: true });
  return entries
    .filter((entry) => entry.isFile() && /\.(jpe?g|png)$/i.test(entry.name))
    .map((entry) => join(entry.parentPath, entry.name));
}

/** Önce kaliteyi (82 → 50), sığmazsa genişliği %15'er düşürerek 300 KB altına iner. */
async function encode(input) {
  const { width = MAX_EDGE, height = MAX_EDGE } = await sharp(input).metadata();
  let edge = Math.min(MAX_EDGE, Math.max(width, height));
  for (;;) {
    for (const quality of [82, 74, 66, 58, 50]) {
      const buffer = await sharp(input)
        .rotate() // EXIF yönünü uygula
        .resize({ width: edge, height: edge, fit: "inside", withoutEnlargement: true })
        .webp({ quality, effort: 5 })
        .toBuffer({ resolveWithObject: true });
      if (buffer.data.length < LIMIT || edge < 400) return { ...buffer, quality };
    }
    edge = Math.round(edge * 0.85);
  }
}

const files = await sources(imagesDir);
if (files.length === 0) {
  console.log("optimize-images: public/images/ altında .jpg/.png bulunamadı.");
  process.exit(0);
}

const rows = [];
for (const file of files) {
  const target = file.slice(0, -extname(file).length) + ".webp";
  const name = relative(imagesDir, file).replaceAll("\\", "/");
  const before = (await stat(file)).size;
  const existing = await stat(target).catch(() => null);

  if (existing && !force && existing.mtimeMs >= (await stat(file)).mtimeMs) {
    rows.push({ name, before, after: existing.size, note: "atlandı (webp güncel)" });
  } else {
    const { data, info, quality } = await encode(file);
    await sharp(data).toFile(target);
    rows.push({ name, before, after: data.length, note: `${info.width}×${info.height} q${quality}` });
  }

  if (!keep) {
    const archived = join(archiveDir, relative(imagesDir, file));
    await mkdir(dirname(archived), { recursive: true });
    await rename(file, archived);
  }
}

const width = Math.max(...rows.map((row) => row.name.length));
console.log(`\n${"Dosya".padEnd(width)}  ${"Önce".padStart(8)}  ${"WebP".padStart(8)}  Durum`);
for (const { name, before, after, note } of rows) {
  const flag = after < LIMIT ? "✓" : "✗ 300 KB üstü";
  console.log(`${name.padEnd(width)}  ${kb(before).padStart(8)}  ${kb(after).padStart(8)}  ${flag} ${note}`);
}
const saved = rows.reduce((sum, row) => sum + row.before - row.after, 0);
console.log(`\n${rows.length} görsel · toplam tasarruf ${kb(saved)}${keep ? "" : " · kaynaklar images-src/ altına taşındı"}`);
if (rows.some((row) => row.after >= LIMIT)) process.exitCode = 1;
