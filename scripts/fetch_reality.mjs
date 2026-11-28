// Tải ảnh thực trạng (Wikimedia Commons, giấy phép CC/PD) cho video + ghi credits.
import fs from "node:fs";
import path from "node:path";
const OUT = path.resolve(import.meta.dirname, "../submission/media/reality");
const FILES = {
  collector: "File:A Vietnamese scrap collector on her work.JPG",
  hanoi_collector: "File:Garbage collector, Hanoi, Vietnam - Hà Nội, Việt Nam (10226150356).jpg",
  mekong_recycling: "File:Vietnam 08 - 139 - Mekong - recycling (3185085587).jpg",
  recycling_workers: "File:Photos showing workers in their work environment engaging in secondary recycling of materials.webp",
  hue_river: "File:Hue Vietnam Perfume-River-01.jpg",
  hue_citadel: "File:Hue Vietnam Citadel-of-Huế-01.jpg",
  plastic_pile: "File:Plastic Trash Pile.jpg",
  landfill: "File:Struggle for survival in the landfill.jpg",
};
const UA = { "User-Agent": "VeChaiOi-hackathon-video/1.0 (educational, non-commercial)" };
const credits = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function getJson(u) { for (let k = 0; k < 6; k++) { const r = await fetch(u, { headers: UA }); const t = await r.text(); try { return JSON.parse(t); } catch { await sleep(5000 * (k + 1)); } } throw new Error("rate limited"); }
async function getBuf(u) { for (let k = 0; k < 6; k++) { const r = await fetch(u, { headers: UA }); if (r.ok) return Buffer.from(await r.arrayBuffer()); await sleep(5000 * (k + 1)); } throw new Error("download failed " + u); }
for (const [key, title] of Object.entries(FILES)) {
  const api = `https://commons.wikimedia.org/w/api.php?action=query&format=json&titles=${encodeURIComponent(title)}&prop=imageinfo&iiprop=url|extmetadata&iiurlwidth=2400&iiextmetadatafilter=LicenseShortName|Artist`;
  await sleep(2500);
  const j = await getJson(api);
  const page = Object.values(j.query.pages)[0];
  const ii = page.imageinfo?.[0];
  if (!ii) { console.log("✗", key, title); continue; }
  await sleep(1500);
  const buf = await getBuf(ii.thumburl || ii.url);
  const ext = (ii.thumburl || ii.url).match(/\.(jpe?g|png|webp)$/i)?.[1]?.toLowerCase() ?? "jpg";
  fs.writeFileSync(path.join(OUT, `${key}.${ext}`), buf);
  const artist = (ii.extmetadata?.Artist?.value ?? "").replace(/<[^>]+>/g, "").trim();
  credits.push({ key, file: `${key}.${ext}`, title: page.title, author: artist, license: ii.extmetadata?.LicenseShortName?.value, source: ii.descriptionurl });
  console.log("✓", key, `${(buf.length / 1e6).toFixed(1)}MB`, ii.extmetadata?.LicenseShortName?.value, "—", artist.slice(0, 40));
}
fs.writeFileSync(path.join(OUT, "CREDITS.json"), JSON.stringify(credits, null, 2));
