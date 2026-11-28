// Xuất submission/deck/deck.html → PNG từng slide (cho video, Devpost gallery) + PDF.
//   node scripts/render-deck.mjs
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";
import puppeteer from "puppeteer-core";

const DECK = path.resolve(import.meta.dirname, "../submission/deck/deck.html");
const OUT = path.resolve(import.meta.dirname, "../submission/deck/out");
fs.mkdirSync(OUT, { recursive: true });
const browser = await puppeteer.launch({ executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe", headless: true, args: ["--allow-file-access-from-files"] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
await page.goto(pathToFileURL(DECK).href, { waitUntil: "networkidle0" });
await page.evaluate(() => document.fonts.ready);
const n = await page.$$eval("section.slide", (s) => s.length);
for (let i = 0; i < n; i++) {
  const el = (await page.$$("section.slide"))[i];
  await el.screenshot({ path: path.join(OUT, `slide_${String(i + 1).padStart(2, "0")}.png`) });
}
await page.pdf({ path: path.join(OUT, "VeChaiOi_deck.pdf"), width: "1920px", height: "1080px", printBackground: true, pageRanges: `1-${n}` });
await browser.close();
console.log(`✓ ${n} slides → ${OUT}`);
