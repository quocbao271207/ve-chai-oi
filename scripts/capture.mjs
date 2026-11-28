// Chụp màn hình app cho slide + video (desktop 1920×1080: khung điện thoại + panel giới thiệu).
// Cần dev server đang chạy:  npm run dev   rồi   node scripts/capture.mjs [lang=en] [base=http://localhost:5173]
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";

const lang = process.argv[2] ?? "en";
const BASE = process.argv[3] ?? "http://localhost:5173";
const OUT = path.resolve(import.meta.dirname, "../submission/media/shots", lang);
fs.mkdirSync(OUT, { recursive: true });
const CHROME = process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe";

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ["--window-size=1920,1080", "--hide-scrollbars"] });
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080, deviceScaleFactor: 1 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** Bấm phần tử có text khớp (button/a/div), ưu tiên phần tử nhỏ nhất. */
async function clickText(re, { within = "body", nth = 0 } = {}) {
  const ok = await page.evaluate(
    (src, flags, within, nth) => {
      const rx = new RegExp(src, flags);
      const els = [...document.querySelector(within).querySelectorAll("button,a,[role=button],div,span")].filter((e) => rx.test((e.innerText || "").trim()) && e.offsetParent);
      els.sort((a, b) => a.innerText.length - b.innerText.length);
      const el = els[nth];
      if (!el) return false;
      (el.closest("button,a,[role=button]") || el).click();
      return true;
    },
    re.source,
    re.flags,
    within,
    nth,
  );
  if (!ok) throw new Error("not found: " + re);
  await sleep(700);
}
async function shot(name, wait = 900) {
  await sleep(wait);
  await page.screenshot({ path: path.join(OUT, `${name}.png`) });
  console.log("✓", name);
}
const go = async (p, wait = 1500) => {
  await page.goto(BASE + p, { waitUntil: "networkidle2" });
  await sleep(wait);
};
const scrollPhone = (y) =>
  page.evaluate((y) => {
    const sc = [...document.querySelectorAll("#phone .overflow-y-auto")].find((e) => e.scrollHeight > e.clientHeight);
    sc?.scrollTo({ top: y, behavior: "instant" });
  }, y);

// Trạng thái sạch + ngôn ngữ
await go("/");
await page.evaluate((lang) => {
  localStorage.clear();
  localStorage.setItem("vechai-lang", JSON.stringify({ state: { lang }, version: 0 }));
}, lang);
await go("/onboarding");
await shot("01_onboarding");

// Hộ gia đình
await clickText(lang === "en" ? /^🏠 Household$/ : /^🏠 Người dùng$/, { within: "aside" });
await go("/u");
await shot("02_home");
await go("/u/scan");
await shot("03_scan");
await clickText(lang === "en" ? /^Pile of old computers$/ : /^Đống máy tính cũ$/);
await page.waitForFunction(() => location.pathname === "/u/result", { timeout: 60000 });
await page.waitForFunction(() => /Safety Shield|Lá chắn an toàn/.test(document.querySelector("#phone")?.innerText ?? ""), { timeout: 60000 });
await shot("04_result", 2500);
await scrollPhone(900);
await clickText(lang === "en" ? /^🥃\s*Broken glass/ : /^🥃\s*Thuỷ tinh vỡ/);
await shot("05_safety_shield");

await go("/u/fund");
await shot("06_fund");
await go("/u/rewards");
await shot("07_rewards");

// Người thu gom
await clickText(lang === "en" ? /^🚲 Collector$/ : /^🚲 Người thu gom$/, { within: "aside" });
await go("/c", 2500);
await shot("08_collector_map");
await clickText(lang === "en" ? /^🔥 Area 1$/ : /^🔥 Vùng 1$/);
await sleep(1500);
const clicked = await page.evaluate(() => {
  const pins = [...document.querySelectorAll("[title=hazard]")].map((e) => e.closest(".vc-pin")).filter(Boolean);
  const vis = pins.find((p) => {
    const r = p.getBoundingClientRect();
    return r.top > 200 && r.top < 700;
  });
  vis?.click();
  return !!vis;
});
if (clicked) await shot("09_hazard_pin", 1200);
await go("/c/route", 3500);
await scrollPhone(380);
await shot("10_route");
await go("/c/team", 1500);
await shot("11_team");

// Đối tác + tác động
await clickText(lang === "en" ? /^🏢 Partner$/ : /^🏢 Đối tác$/, { within: "aside" });
await go("/p", 2500);
await shot("12_partner");
await go("/impact", 1500);
await shot("13_impact");
await scrollPhone(1100);
await shot("14_impact_scale");

await browser.close();
console.log("→", OUT);
