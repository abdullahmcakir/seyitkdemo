#!/usr/bin/env node
/**
 * Saleor Dashboard Türkçe çeviri katmanı.
 *
 * Saleor'un resmi Türkçe çevirisi çok eksik (~%6). Bu betik:
 *   1. Panel sürümüne ait İngilizce metinleri (defaultMessages.json) ve resmi tr.json'u indirir,
 *   2. ceviri.json'daki bizim çevirilerimizle birleştirir (öncelik: bizim > resmi > İngilizce),
 *   3. Her çeviriyi ICU biçimine göre denetler (değişkenler, çoğul/seçim kalıpları, <etiketler>),
 *   4. Panelin yüklediği biçimde dist/tr.js üretir (nginx bunu Türkçe dosyasının yerine sunar).
 *
 * Kullanım (backend/ klasöründen):
 *   node panel-ceviri/olustur.mjs                 → dist/tr.js üret + kapsama raporu
 *   node panel-ceviri/olustur.mjs --eksikler      → çevrilmemiş metinleri eksikler.json'a yaz
 *   node panel-ceviri/olustur.mjs --surum 3.23.44 → belirli panel sürümü (varsayılan: docker-compose.yml)
 *
 * Saleor yükseltmesinden sonra: betiği tekrar çalıştırın; yeni metinler eksikler.json'da listelenir,
 * çevirip ceviri.json'a ekleyin, sonra `docker compose restart dashboard`.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const flag = (n) => args.includes(n);
const opt = (n) => (args.includes(n) ? args[args.indexOf(n) + 1] : undefined);

function composeVersion() {
  const yml = fs.readFileSync(path.join(DIR, "..", "docker-compose.yml"), "utf8");
  const m = yml.match(/saleor-dashboard:\$\{DASHBOARD_VERSION:-([\d.]+)\}/);
  return m?.[1];
}
const VERSION = opt("--surum") || process.env.DASHBOARD_VERSION || composeVersion();
if (!VERSION) throw new Error("Panel sürümü bulunamadı (--surum 3.23.44 verin)");

// ---------------------------------------------------------------------------
// Kaynak dosyalar (sürüm başına önbelleklenir)

async function source(name) {
  const cacheDir = path.join(DIR, "kaynak", VERSION);
  const file = path.join(cacheDir, name);
  if (!fs.existsSync(file)) {
    const url = `https://raw.githubusercontent.com/saleor/saleor-dashboard/${VERSION}/locale/${name}`;
    const res = await fetch(url);
    if (!res.ok) throw new Error(`${url} indirilemedi: ${res.status}`);
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(file, await res.text());
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

const str = (v) => (v && typeof v === "object" ? v.string : v);

// ---------------------------------------------------------------------------
// ICU mesaj imzası: değişken adları/tipleri, çoğul/seçim anahtarları, etiketler.
// Çeviri, İngilizce ile aynı imzaya sahip olmalı; yoksa panel o metinde hata verir.

function signature(msg) {
  const out = [];
  let i = 0;
  const s = msg;

  function readUntil(chars) {
    let r = "";
    while (i < s.length && !chars.includes(s[i])) r += s[i++];
    return r;
  }
  function skipWs() {
    while (i < s.length && /\s/.test(s[i])) i++;
  }
  function parseText(depth) {
    while (i < s.length) {
      const c = s[i];
      if (c === "'" && (s[i + 1] === "{" || s[i + 1] === "}" || s[i + 1] === "<")) {
        i++;
        readUntil(["'"]);
        i++;
      } else if (c === "'" && s[i + 1] === "'") {
        i += 2;
      } else if (c === "{") {
        i++;
        parseArg();
      } else if (c === "}") {
        if (depth === 0) throw new Error(`fazladan '}' (konum ${i})`);
        return;
      } else if (c === "<") {
        const m = s.slice(i).match(/^<(\/?)([a-zA-Z][\w-]*)\s*(\/?)>/);
        if (m) {
          out.push(`tag:${m[1]}${m[2]}${m[3]}`);
          i += m[0].length;
        } else i++;
      } else i++;
    }
    if (depth > 0) throw new Error("kapanmamış '{'");
  }
  function parseArg() {
    skipWs();
    const name = readUntil([",", "}"]).trim();
    if (!/^[\w.]+$/.test(name)) throw new Error(`geçersiz değişken adı '${name}'`);
    if (s[i] === "}") {
      out.push(`arg:${name}`);
      i++;
      return;
    }
    i++; // ,
    skipWs();
    const type = readUntil([",", "}"]).trim();
    if (s[i] === "}") {
      out.push(`arg:${name}:${type}`);
      i++;
      return;
    }
    i++; // ,
    if (["plural", "select", "selectordinal"].includes(type)) {
      const keys = [];
      for (;;) {
        skipWs();
        if (s[i] === "}") {
          i++;
          break;
        }
        const key = readUntil(["{", " ", "\n", "\t"]).trim();
        skipWs();
        if (key.startsWith("offset:")) continue;
        if (s[i] !== "{") throw new Error(`'${name}' için '${key}' seçeneğinden sonra '{' bekleniyor`);
        i++;
        keys.push(key);
        parseText(1);
        if (s[i] !== "}") throw new Error(`'${name}' seçeneği kapanmamış`);
        i++;
      }
      // Türkçe çoğulda yalnızca "other" yeterli; anahtarları "other" + tam sayı seçiciler olarak normalize et
      const norm = type === "plural" ? keys.filter((k) => k === "other" || k.startsWith("=")) : keys;
      out.push(`arg:${name}:${type}[${[...new Set(norm)].sort().join("|")}]`);
    } else {
      readUntil(["}"]); // number/date/time stili
      i++;
      out.push(`arg:${name}:${type}`);
    }
  }
  parseText(0);
  return out.sort().join(" ");
}

// ---------------------------------------------------------------------------

const en = await source("defaultMessages.json");
const official = await source("tr.json");
const oursFile = path.join(DIR, "ceviri.json");
const ours = fs.existsSync(oursFile) ? JSON.parse(fs.readFileSync(oursFile, "utf8")) : {};

const ids = Object.keys(en);
const isTranslated = (id, t) => t && t.trim() && t !== str(en[id]);

if (flag("--eksikler")) {
  // Aynı İngilizce metin tek kez listelenir; çeviri tüm kimliklere uygulanır (ceviri.json "metin" anahtarlarıyla)
  const missing = {};
  for (const id of ids) {
    const e = str(en[id]);
    if (isTranslated(id, ours[id]) || ours[`metin:${e}`] || isTranslated(id, str(official[id]))) continue;
    (missing[e] ??= { ornekBaglam: en[id].context ?? "", kimlikler: [] }).kimlikler.push(id);
  }
  const list = Object.entries(missing).map(([metin, v]) => ({ metin, baglam: v.ornekBaglam, adet: v.kimlikler.length }));
  fs.writeFileSync(path.join(DIR, "eksikler.json"), JSON.stringify(list, null, 1));
  console.log(`Çevrilmemiş benzersiz metin: ${list.length} (kimlik: ${Object.values(missing).reduce((n, v) => n + v.kimlikler.length, 0)}) → eksikler.json`);
  process.exit(0);
}

// Birleştir + denetle
const result = {};
const problems = [];
let fromOurs = 0, fromOfficial = 0, english = 0;
for (const id of ids) {
  const e = str(en[id]);
  const candidates = [
    ["bizim", ours[id] ?? ours[`metin:${e}`]],
    ["resmi", str(official[id])],
  ];
  let chosen = null;
  for (const [src, t] of candidates) {
    if (!isTranslated(id, t)) continue;
    try {
      const a = signature(e), b = signature(t);
      if (a !== b) throw new Error(`imza farklı\n      EN: ${a}\n      TR: ${b}`);
      chosen = [src, t];
      break;
    } catch (err) {
      problems.push(`[${src}] ${id}: ${err.message}\n      EN: ${e}\n      TR: ${t}`);
    }
  }
  if (chosen?.[0] === "bizim") fromOurs++;
  else if (chosen?.[0] === "resmi") fromOfficial++;
  else english++;
  result[id] = { string: chosen ? chosen[1] : e };
}

const outDir = path.join(DIR, "dist");
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(
  path.join(outDir, "tr.js"),
  `/* Saleor Dashboard ${VERSION} Türkçe — backend/panel-ceviri/olustur.mjs ile üretildi, elle düzenlemeyin. */\nexport default ${JSON.stringify(result)};\n`
);

const pct = (n) => ((100 * n) / ids.length).toFixed(1);
console.log(`Panel ${VERSION}: ${ids.length} metin`);
console.log(`  Türkçe (bizim çeviri): ${fromOurs}  (%${pct(fromOurs)})`);
console.log(`  Türkçe (resmi çeviri): ${fromOfficial}  (%${pct(fromOfficial)})`);
console.log(`  İngilizce kalan:       ${english}  (%${pct(english)})`);
if (problems.length) {
  console.log(`\n${problems.length} çeviri biçim hatası nedeniyle atlandı (İngilizce/resmi kullanıldı):`);
  for (const p of problems.slice(0, 40)) console.log("  - " + p);
  if (problems.length > 40) console.log(`  … ve ${problems.length - 40} tane daha`);
}
console.log(`\n→ ${path.relative(process.cwd(), path.join(outDir, "tr.js"))}`);
