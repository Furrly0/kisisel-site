/**
 * Next.js 16, Windows'ta `output: 'export'` sırasında RSC ön yükleme dosyalarını
 * `__next.a.b.txt` yerine `__next.a/b.txt` klasörleri olarak yazıyor; istemci 404 alıyor.
 * Bu betik klasörleri beklenen düz dosya adlarına çevirir. Sorun yoksa hiçbir şey yapmaz.
 */
import { readdir, rename, rm } from "node:fs/promises";
import { join, relative, sep } from "node:path";

const outDir = join(import.meta.dirname, "..", "out");
let moved = 0;

async function filesIn(directory) {
  const entries = await readdir(directory, { withFileTypes: true, recursive: true });
  return entries.filter((entry) => entry.isFile()).map((entry) => join(entry.parentPath, entry.name));
}

async function walk(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    if (!entry.isDirectory() || entry.name === "_next") continue;
    const path = join(directory, entry.name);
    if (!entry.name.startsWith("__next.")) {
      await walk(path);
      continue;
    }
    for (const file of await filesIn(path)) {
      await rename(file, join(directory, relative(directory, file).split(sep).join(".")));
      moved += 1;
    }
    await rm(path, { recursive: true });
  }
}

await walk(outDir);
console.log(`fix-export: ${moved} ön yükleme dosyası düzeltildi.`);
