#!/usr/bin/env node
/**
 * Toplu çeviri yardımcısı (olustur.mjs --eksikler çıktısıyla çalışır).
 *
 *   node panel-ceviri/ceviri-araci.mjs parcala [boyut]
 *       eksikler.json'u numaralı parçalara böler: parcalar/NN.txt  (satır: "no<TAB>İngilizce<TAB>[bağlam]")
 *   node panel-ceviri/ceviri-araci.mjs ekle <dosya.txt>
 *       "no<TAB>Türkçe" satırlarını okuyup ceviri.json'a ekler ("metin:<İngilizce>" anahtarıyla;
 *       aynı İngilizce metnin geçtiği tüm yerlere uygulanır). Satır içi yeni satır: \n
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const DIR = path.dirname(fileURLToPath(import.meta.url));
const [cmd, arg] = process.argv.slice(2);
const missing = JSON.parse(fs.readFileSync(path.join(DIR, "eksikler.json"), "utf8"));
const esc = (s) => s.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/\t/g, "\\t");
const unesc = (s) => s.replace(/\\(n|t|\\)/g, (_, c) => (c === "n" ? "\n" : c === "t" ? "\t" : "\\"));

if (cmd === "parcala") {
  const size = Number(arg) || 300;
  const out = path.join(DIR, "parcalar");
  fs.rmSync(out, { recursive: true, force: true });
  fs.mkdirSync(out);
  for (let p = 0; p * size < missing.length; p++) {
    const lines = missing
      .slice(p * size, (p + 1) * size)
      .map((m, k) => `${p * size + k}\t${esc(m.metin)}\t${m.baglam ? `[${esc(m.baglam).slice(0, 70)}]` : ""}`);
    fs.writeFileSync(path.join(out, `${String(p + 1).padStart(2, "0")}.txt`), lines.join("\n") + "\n");
  }
  console.log(`${missing.length} metin → ${Math.ceil(missing.length / size)} parça (parcalar/)`);
} else if (cmd === "ekle") {
  const file = path.join(DIR, "ceviri.json");
  const ours = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, "utf8")) : {};
  let added = 0;
  const bad = [];
  for (const line of fs.readFileSync(arg, "utf8").split(/\r?\n/)) {
    if (!line.trim()) continue;
    const tab = line.indexOf("\t");
    const no = Number(line.slice(0, tab));
    const tr = unesc(line.slice(tab + 1).trimEnd());
    if (tab < 0 || !Number.isInteger(no) || !missing[no] || !tr) {
      bad.push(line.slice(0, 60));
      continue;
    }
    ours[`metin:${missing[no].metin}`] = tr;
    added++;
  }
  const sorted = Object.fromEntries(Object.entries(ours).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(file, JSON.stringify(sorted, null, 1) + "\n");
  console.log(`${added} çeviri eklendi (toplam ${Object.keys(sorted).length})${bad.length ? `; okunamayan satır: ${bad.length}\n  ${bad.slice(0, 5).join("\n  ")}` : ""}`);
} else {
  console.log("Kullanım: parcala [boyut] | ekle <dosya.txt>");
}
