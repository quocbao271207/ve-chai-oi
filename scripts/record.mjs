// Quay thao tác thật trên app (webm 1920×1080) cho video demo — có con trỏ ảo + hiệu ứng bấm.
//   node scripts/record.mjs [lang=en] [base=http://localhost:5173]
import fs from "node:fs";
import path from "node:path";
import puppeteer from "puppeteer-core";
import { execSync } from "node:child_process";

const lang = process.argv[2] ?? "en";
const BASE = process.argv[3] ?? "http://localhost:5173";
const OUT = path.resolve(import.meta.dirname, "../submission/media/rec", lang);
fs.mkdirSync(OUT, { recursive: true });
const FFMPEG = execSync(`"${path.resolve(import.meta.dirname, "../ml/.venv/Scripts/python.exe")}" -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())"`).toString().trim();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const en = lang === "en";

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME ?? "C:/Program Files/Google/Chrome/Application/chrome.exe",
  headless: true,
  args: ["--window-size=1920,1080", "--hide-scrollbars", "--disable-gpu-vsync"],
});
const page = await browser.newPage();
await page.setViewport({ width: 1920, height: 1080 });

// Con trỏ ảo: chấm tròn theo chuột + gợn sóng khi bấm.
await page.evaluateOnNewDocument(() => {
  window.addEventListener("DOMContentLoaded", () => {
    const st = document.createElement("style");
    st.textContent = `#vc-cursor{position:fixed;z-index:2147483647;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;background:rgba(255,255,255,.35);border:3px solid #F5B82E;box-shadow:0 4px 14px rgba(0,0,0,.35);pointer-events:none;transition:transform .12s;left:-100px;top:-100px}
      #vc-cursor.down{transform:scale(.7)}
      .vc-ripple{position:fixed;z-index:2147483646;width:20px;height:20px;margin:-10px 0 0 -10px;border-radius:50%;border:4px solid #F5B82E;pointer-events:none;animation:vcr .55s ease-out forwards}
      @keyframes vcr{to{transform:scale(4.5);opacity:0}}`;
    document.head.appendChild(st);
    const c = document.createElement("div");
    c.id = "vc-cursor";
    document.body.appendChild(c);
    window.addEventListener("mousemove", (e) => { c.style.left = e.clientX + "px"; c.style.top = e.clientY + "px"; }, true);
    window.addEventListener("mousedown", (e) => {
      c.classList.add("down");
      const r = document.createElement("div");
      r.className = "vc-ripple";
      r.style.left = e.clientX + "px";
      r.style.top = e.clientY + "px";
      document.body.appendChild(r);
      setTimeout(() => r.remove(), 600);
    }, true);
    window.addEventListener("mouseup", () => c.classList.remove("down"), true);
  });
});

let mx = 1500, my = 700;
async function moveTo(x, y, steps = 28) {
  await page.mouse.move(x, y, { steps });
  mx = x; my = y;
}
/** Tìm phần tử theo text, di chuột tới và bấm. */
async function clickText(re, { within = "body", offsetY = 0 } = {}) {
  const box = await page.evaluate((src, flags, within) => {
    const rx = new RegExp(src, flags);
    const els = [...document.querySelector(within).querySelectorAll("button,a,[role=button],div,span,label")].filter((e) => rx.test((e.innerText || "").trim()) && e.offsetParent);
    els.sort((a, b) => a.innerText.length - b.innerText.length);
    const el = els[0] && (els[0].closest("button,a,[role=button],label") || els[0]);
    if (!el) return null;
    el.scrollIntoView({ block: "nearest" });
    const r = el.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  }, re.source, re.flags, within);
  if (!box) throw new Error("not found " + re);
  await moveTo(box.x, box.y + offsetY);
  await sleep(150);
  await page.mouse.down();
  await sleep(90);
  await page.mouse.up();
}
async function clickAt(x, y) {
  await moveTo(x, y);
  await sleep(120);
  await page.mouse.down();
  await sleep(90);
  await page.mouse.up();
}
const scrollPhone = (y) =>
  page.evaluate((y) => {
    const sc = [...document.querySelectorAll("#phone .overflow-y-auto")].find((e) => e.scrollHeight > e.clientHeight);
    sc?.scrollTo({ top: y, behavior: "smooth" });
  }, y);
const go = async (p, wait = 1500) => {
  await page.goto(BASE + p, { waitUntil: "networkidle2" });
  await sleep(wait);
};
async function rec(name, fn) {
  const file = path.join(OUT, `${name}.webm`);
  const r = await page.screencast({ path: file, ffmpegPath: FFMPEG });
  await moveTo(mx, my, 1);
  await fn();
  await r.stop();
  console.log("● rec", name);
}

// Chuẩn bị: ngôn ngữ, vai Hộ gia đình
await go("/");
await page.evaluate((lang) => { localStorage.clear(); localStorage.setItem("vechai-lang", JSON.stringify({ state: { lang }, version: 0 })); }, lang);
await go("/onboarding");
await page.evaluate((en) => [...document.querySelectorAll("aside button")].find((b) => (en ? /Household/ : /Người dùng/).test(b.innerText))?.click(), en);
await go("/u/scan", 2000);

await rec("r1_scan_price_safety", async () => {
  await sleep(600);
  await clickText(en ? /^Pile of old computers$/ : /^Đống máy tính cũ$/);
  await page.waitForFunction(() => /Safety Shield|Lá chắn an toàn/.test(document.querySelector("#phone")?.innerText ?? ""), { timeout: 60000 });
  await moveTo(1250, 620);
  await sleep(3200);
  await scrollPhone(560);
  await sleep(1400);
  await scrollPhone(900);
  await sleep(1200);
  await clickText(en ? /^🥃\s*Broken glass/ : /^🥃\s*Thuỷ tinh vỡ/);
  await sleep(2200);
});

// Người thu gom
await page.evaluate((en) => [...document.querySelectorAll("aside button")].find((b) => (en ? /Collector/ : /Người thu gom/).test(b.innerText))?.click(), en);
await go("/c", 2500);
await rec("r2_collector_map", async () => {
  await sleep(900);
  await clickText(en ? /^🔥 Area 1$/ : /^🔥 Vùng 1$/);
  await sleep(2200);
  const pin = await page.evaluate(() => {
    const pins = [...document.querySelectorAll("[title=hazard]")].map((e) => e.closest(".vc-pin")).filter(Boolean);
    const p = pins.find((p) => { const r = p.getBoundingClientRect(); return r.top > 250 && r.top < 650 && r.left > 1000 && r.left < 1380; });
    if (!p) return null;
    const r = p.firstElementChild.getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  });
  if (pin) await clickAt(pin.x, pin.y);
  await sleep(2600);
});

await go("/c/route", 3500);
await rec("r3_route", async () => {
  await scrollPhone(330);
  await sleep(1300);
  await clickText(en ? /Walk$/ : /Đi bộ$/);
  await sleep(1500);
  await clickText(en ? /Cargo tricycle$/ : /Xe ba gác$/);
  await sleep(1500);
  await clickText(/^2h$/);
  await sleep(1500);
  await clickText(en ? /Bicycle$/ : /Xe đạp$/);
  await sleep(1800);
});

// Hộ gia đình: quỹ + tác động
await page.evaluate((en) => [...document.querySelectorAll("aside button")].find((b) => (en ? /Household/ : /Người dùng/).test(b.innerText))?.click(), en);
await go("/u/fund", 1800);
await rec("r4_fund", async () => {
  await sleep(700);
  await clickText(en ? /^Give Seeds$/ : /^Góp Hạt$/);
  await sleep(1000);
  await clickText(/^200$/);
  await sleep(700);
  await clickText(en ? /^Give 200 Seeds$/ : /^Góp 200 Hạt$/);
  await sleep(2400);
});

await go("/impact", 1800);
await rec("r5_impact", async () => {
  await sleep(1200);
  await scrollPhone(1050);
  await sleep(1500);
  const s = await page.evaluate(() => {
    const r = document.querySelector('#phone input[type=range]').getBoundingClientRect();
    return { x0: r.left + r.width * 0.18, x1: r.left + r.width * 0.82, y: r.top + r.height / 2 };
  });
  await moveTo(s.x0, s.y);
  await page.mouse.down();
  await moveTo(s.x1, s.y, 60);
  await page.mouse.up();
  await sleep(2000);
});

await browser.close();
console.log("→", OUT);
