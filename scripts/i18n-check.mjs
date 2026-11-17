// Kiểm tra chuỗi thiếu bản dịch: node scripts/i18n-check.mjs
// Quét mọi t("...") trong src và so với các khoá trong src/i18n/en/*.ts.
import fs from "node:fs";
import path from "node:path";

const root = path.resolve(import.meta.dirname, "..");
const walk = (d) =>
  fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(d, e.name);
    if (e.isDirectory()) return p.includes(`${path.sep}i18n`) ? [] : walk(p);
    return /\.(tsx?|mts)$/.test(e.name) ? [p] : [];
  });

const strLit = /"((?:[^"\\]|\\.)*)"/;
const used = new Map();
for (const f of walk(path.join(root, "src"))) {
  const src = fs.readFileSync(f, "utf8");
  for (const m of src.matchAll(/\bt\(\s*"((?:[^"\\]|\\.)*)"/g)) {
    const k = JSON.parse(`"${m[1]}"`);
    if (!used.has(k)) used.set(k, path.relative(root, f));
  }
}

const keys = new Set();
const dictDir = path.join(root, "src", "i18n", "en");
for (const f of fs.readdirSync(dictDir)) {
  const src = fs.readFileSync(path.join(dictDir, f), "utf8");
  for (const line of src.split("\n")) {
    const m = line.match(new RegExp(`^\\s*${strLit.source}\\s*:`));
    if (m) keys.add(JSON.parse(`"${m[1]}"`));
  }
}

const missing = [...used].filter(([k]) => !keys.has(k));
const hasViet = /[ăâđêôơưàáảãạèéẻẽẹìíỉĩịòóỏõọùúủũụỳýỷỹỵ]/i;
const real = missing.filter(([k]) => hasViet.test(k));
console.log(`t() strings used: ${used.size} · dictionary keys: ${keys.size} · missing (Vietnamese): ${real.length}`);
for (const [k, f] of real) console.log(`  ${f}: ${JSON.stringify(k)}`);
process.exitCode = real.length ? 1 : 0;
