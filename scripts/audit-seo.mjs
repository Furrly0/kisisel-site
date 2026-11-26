/**
 * `npm run audit` — `npm run build` sonrası out/ klasöründeki statik HTML'i denetler:
 * tek <h1>, doğru lang, img alt, kırık iç bağlantı/görsel, benzersiz title + description,
 * canonical + hreflang (tr, en, x-default), OpenGraph, geçerli JSON-LD, sitemap/robots/llms.txt.
 */
import { existsSync, statSync } from "node:fs";
import { readFile, readdir } from "node:fs/promises";
import { join, relative } from "node:path";

const outDir = join(import.meta.dirname, "..", "out");
const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://furkanaltay.vercel.app").replace(/\/+$/, "");
const errors = [];
const fail = (page, message) => errors.push(`${page}: ${message}`);

if (!existsSync(outDir)) {
  console.error("out/ yok — önce `npm run build` çalıştırın.");
  process.exit(1);
}

const decode = (s) => s.replace(/&amp;/g, "&").replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">");
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`, "i"))?.[1];
const metaContent = (html, key, value) =>
  [...html.matchAll(/<meta\s[^>]*>/gi)].map((m) => m[0]).find((tag) => attr(tag, key) === value);

/** Site içi yolu out/ dosyasına çevirir: /tr/blog/ → out/tr/blog/index.html */
function resolveInternal(href) {
  let path = decodeURI(href.split("#")[0].split("?")[0]);
  if (path.startsWith(SITE_URL)) path = path.slice(SITE_URL.length) || "/";
  if (!path.startsWith("/")) return null;
  const file = join(outDir, path);
  return [file, join(file, "index.html"), `${file}.html`].some((candidate) => existsSync(candidate) && statSync(candidate).isFile());
}

const htmlFiles = (await readdir(outDir, { recursive: true, withFileTypes: true }))
  .filter((entry) => entry.isFile() && entry.name.endsWith(".html"))
  .map((entry) => join(entry.parentPath, entry.name))
  .filter((file) => !relative(outDir, file).startsWith("_next"));

const indexable = [];
const titles = new Map();
const descriptions = new Map();
const schemaTypes = new Set();
let linkCount = 0;
let imgCount = 0;

for (const file of htmlFiles) {
  const page = "/" + relative(outDir, file).replaceAll("\\", "/").replace(/index\.html$/, "");
  const html = await readFile(file, "utf8");
  const isNotFound = /^\/(404|_not-found)/.test(page);
  const isRedirect = page === "/";
  const expectedLang = page.startsWith("/en/") ? "en" : "tr";

  // lang
  const lang = html.match(/<html[^>]*\slang="([^"]+)"/i)?.[1];
  if (lang !== expectedLang && !isNotFound) fail(page, `lang="${lang}" (beklenen "${expectedLang}")`);

  // h1
  const h1 = (html.match(/<h1[\s>]/gi) ?? []).length;
  if (h1 !== 1 && !isRedirect && !isNotFound) fail(page, `${h1} adet <h1>`);

  // img alt + src
  for (const [tag] of html.matchAll(/<img\s[^>]*>/gi)) {
    imgCount += 1;
    if (attr(tag, "alt") === undefined) fail(page, `alt'sız <img>: ${tag.slice(0, 80)}`);
    const src = attr(tag, "src");
    if (src && src.startsWith("/") && !resolveInternal(src)) fail(page, `kırık görsel: ${src}`);
  }

  // iç bağlantılar
  for (const [, href] of html.matchAll(/<a\s[^>]*?href="([^"]+)"/gi)) {
    const target = decode(href);
    if (!(target.startsWith("/") || target.startsWith(SITE_URL))) continue;
    linkCount += 1;
    if (!resolveInternal(target)) fail(page, `kırık iç bağlantı: ${target}`);
  }

  if (isRedirect || isNotFound) continue;
  indexable.push(page);

  // title + description
  const title = decode(html.match(/<title>([^<]*)<\/title>/i)?.[1] ?? "");
  const description = decode(attr(metaContent(html, "name", "description") ?? "", "content") ?? "");
  if (!title) fail(page, "title yok");
  if (!description) fail(page, "description yok");
  if (titles.has(title)) fail(page, `title tekrar: "${title}" (${titles.get(title)})`);
  if (descriptions.has(description)) fail(page, `description tekrar (${descriptions.get(description)})`);
  titles.set(title, page);
  descriptions.set(description, page);

  // canonical + hreflang
  const canonical = html.match(/<link rel="canonical" href="([^"]+)"/i)?.[1];
  if (canonical !== `${SITE_URL}${page}`) fail(page, `canonical hatalı: ${canonical}`);
  for (const hreflang of ["tr", "en", "x-default"]) {
    const alt = html.match(new RegExp(`<link rel="alternate" hrefLang="${hreflang}" href="([^"]+)"`, "i"))?.[1];
    if (!alt?.startsWith(SITE_URL)) fail(page, `hreflang ${hreflang} yok`);
    else if (!resolveInternal(alt)) fail(page, `hreflang ${hreflang} kırık: ${alt}`);
  }

  // OpenGraph
  for (const key of ["og:title", "og:description", "og:url", "og:locale", "og:type", "og:site_name"]) {
    if (!metaContent(html, "property", key)) fail(page, `${key} yok`);
  }
  const ogUrl = attr(metaContent(html, "property", "og:url") ?? "", "content");
  if (ogUrl && ogUrl !== `${SITE_URL}${page}`) fail(page, `og:url hatalı: ${ogUrl}`);

  // JSON-LD
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/gi)];
  if (blocks.length === 0) fail(page, "JSON-LD yok");
  for (const [, raw] of blocks) {
    let data;
    try {
      data = JSON.parse(raw);
    } catch (error) {
      fail(page, `JSON-LD parse hatası: ${error.message}`);
      continue;
    }
    if (data["@context"] !== "https://schema.org") fail(page, "JSON-LD @context eksik");
    const nodes = data["@graph"] ?? [data];
    for (const node of nodes) {
      if (!node["@type"]) fail(page, "JSON-LD düğümünde @type yok");
      schemaTypes.add(node["@type"]);
    }
    // Tüm URL alanları tam URL olmalı; @id referansları tanımlı bir düğüme gitmeli.
    const defined = new Set(nodes.map((node) => node["@id"]).filter(Boolean));
    JSON.stringify(data, (key, value) => {
      if (["url", "contentUrl", "image", "mainEntityOfPage"].includes(key) && typeof value === "string" && !/^https?:\/\//.test(value))
        fail(page, `JSON-LD göreli URL (${key}): ${value}`);
      if (key === "@id" && typeof value === "string" && !value.startsWith("http")) fail(page, `JSON-LD @id göreli: ${value}`);
      return value;
    });
    JSON.stringify(data, (key, value) => {
      if (value && typeof value === "object" && !Array.isArray(value) && Object.keys(value).length === 1 && value["@id"]) {
        const id = value["@id"];
        const local = id.split("#")[0] === `${SITE_URL}${page}` || defined.has(id);
        if (!local && !id.endsWith("/#website")) fail(page, `JSON-LD @id referansı tanımsız: ${id}`);
      }
      return value;
    });
  }
}

// sitemap / robots / llms.txt
const sitemapPath = join(outDir, "sitemap.xml");
const robotsPath = join(outDir, "robots.txt");
let sitemapUrls = [];
if (!existsSync(sitemapPath)) fail("/sitemap.xml", "üretilmedi");
else {
  const xml = await readFile(sitemapPath, "utf8");
  sitemapUrls = [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const url of sitemapUrls) if (!resolveInternal(url)) fail("/sitemap.xml", `kırık URL: ${url}`);
  const listed = new Set(sitemapUrls.map((url) => url.slice(SITE_URL.length)));
  for (const page of indexable) if (!listed.has(page)) fail("/sitemap.xml", `eksik sayfa: ${page}`);
  if (!xml.includes('hreflang="x-default"')) fail("/sitemap.xml", "hreflang alternatifleri yok");
}
if (!existsSync(robotsPath)) fail("/robots.txt", "üretilmedi");
else if (!(await readFile(robotsPath, "utf8")).includes(`Sitemap: ${SITE_URL}/sitemap.xml`)) fail("/robots.txt", "Sitemap satırı yok");
if (!existsSync(join(outDir, "llms.txt"))) fail("/llms.txt", "kopyalanmadı");

console.log(`\nSEO/GEO/A11y denetimi — ${SITE_URL}`);
console.log(`HTML dosyası: ${htmlFiles.length} · indekslenebilir sayfa: ${indexable.length} · sitemap URL: ${sitemapUrls.length}`);
console.log(`İç bağlantı: ${linkCount} · <img>: ${imgCount} · JSON-LD tipleri: ${[...schemaTypes].sort().join(", ")}`);
if (errors.length) {
  console.log(`\n✗ ${errors.length} sorun:`);
  for (const error of errors) console.log(`  - ${error}`);
  process.exit(1);
}
console.log("✓ Tüm kontroller geçti.");
