# Ve Chai Ơi! ♻️

**Snap a photo of your recyclables. See what they're worth. Hand them to the right person, safely.**

*Ve chai* is what Vietnamese people call household scrap: bottles, cans, cardboard. Thousands of informal waste pickers, mostly middle-aged women, buy it door to door. Ve Chai Ơi! ("Hey, scrap collector!") connects households with these collectors in **Huế, Vietnam**. An AI prices each pile from a photo, flags hazards before pickup, and plans the collector's route.

> 🇻🇳 Vietnamese version: [README.vi.md](README.vi.md)

**Live demo:** https://ve-chai-oi.vercel.app (on-device AI, works offline, press **▶ Guided demo**) · **Video:** _add your video link here_

> The public demo runs **without a server**, so detection uses our on-device YOLO model. For best results, use the sample **"Old computers" (Đống máy tính cũ)** or photograph 1–4 bottles or cans. Dense piles need the Claude server (see *Run it*).

---

## The problem

- Huế generates **10–12 tonnes of plastic and plastic-bag waste every day** ([Tạp chí Công Thương](https://tapchicongthuong.vn/dich-vu-muon-va-tra-tui-mua-sam-cho-khach-du-lich-nham-giam-rac-thai-nhua-mot-lan-tai-thanh-pho-hue-113069.htm)). A lot of it is plastic that scrap yards would buy, but households don't know its value or who to sell it to.
- Waste pickers work blind. A survey of 246 pickers in Ho Chi Minh City found common skin and lung disease and injuries from sharp objects ([VietnamNet](https://vietnamnet.vn/en/waste-removal-workers-face-multiple-serious-health-risks-E15494.html)). They never know what is inside a bag before they grab it.
- Household hazardous waste (batteries, aerosols, chemicals) is the category Huế residents sort wrongly most often ([Tạp chí Môi trường](https://vjol.info.vn/vea/article/download/133890/110034)).

## What it does

| | |
|---|---|
| 📸 **Snap & price** | Photograph a pile and the AI draws a box around each item, counts it per material (10 classes) and adds a price tag per material. You get the total value, weight and CO₂ avoided. Users can correct counts. |
| 🛡️ **Safety Shield** *(new)* | The AI flags **broken glass, sharp metal, needles, gas canisters, swollen batteries and chemicals** in the photo. The household confirms them and gets prep instructions ("wrap shards in newspaper, write BROKEN GLASS"). Collectors see ⚠️ pins on the map and hear the warning read aloud before they arrive. |
| 🚚 **Post or drop off** | Donate or sell to a nearby collector (the public map only shows a ~150 m circle; the exact address unlocks after a collector claims the post). You can also drop off at a partner yard yourself and compare yard prices. |
| 🗺️ **Collector route planner** | Solves a **capacity-constrained Orienteering Problem**: it picks *which* posts to visit and *in what order* to maximise income within a time budget and vehicle load, ending at the best-paying yard. Uses greedy insertion plus 2-opt, with real street geometry from OSRM/OpenStreetMap. **Benchmark: +62.6% income vs. "nearest house first"** across 550 random scenarios, never worse than that baseline, and runs in under 20 ms (p95). See below. |
| 🌍 **Impact dashboard** *(new)* | Shows tonnes recycled, CO₂ avoided, collector income and safety warnings sent. A scale-up slider projects city-wide impact from pilot rates, with every assumption shown. |
| 🏢 **EPR partner dashboard** | Verified, QR-confirmed recycling data for packaging producers who must meet Vietnam's mandatory recycling rates (Decree 05/2025). Includes CSV export. |
| 🌱 **Green Seeds** | Points, a growing tree, badges, weekly streaks and reward milestones. Points only count after a collector or yard **scans the handover QR**, and reused photos are caught with perceptual hashing. |
| 👵 **Built for older collectors** | Voice read-out (Web Speech API), team mode that auto-assigns orders across a collector co-op, and a filter that skips tiny orders. |

Fully bilingual (🇻🇳 / 🇬🇧). Installable as a PWA that **works offline** after the first visit: a service worker pre-caches the app, the ONNX model and the WASM runtime. A **▶ Guided demo** walks first-time viewers through all three roles in about 2 minutes.

## Measured, not claimed

| What | Result | How to reproduce |
|---|---|---|
| Route optimizer vs. nearest-house-first (what collectors do today) | **+62.6% income** overall (walk +72.8%, bike +72.4%, cargo trike +52.1%); ≥ baseline in 100% of 550 scenarios; p95 runtime 12 ms | `npm run bench:route` → [docs/route-benchmark.json](docs/route-benchmark.json) |
| Correctness | 32 unit tests: route time/capacity limits, pricing, points, streaks, hazard parsing, location privacy radius, duplicate-photo hashing | `npm test` |
| Offline | App, sample photos and the on-device model all load and run with the server stopped (verified in a production build) | `npm run build && npx vite preview`, load once, stop the server, reload |
| On-device detector | 1–4 items: 90% of images counted within ±10%; dense real piles: under-counts (known limitation) | [ml/README.md](ml/README.md) |

CI (GitHub Actions) runs typecheck → translation check → tests → benchmark → build on every push.

## How it's built

```
src/            React 19 · Vite · Tailwind v4 · Zustand · React-Leaflet · Motion
  lib/detect.ts       Detection pipeline: Claude vision → on-device YOLO → manual
  lib/localDetect.ts  YOLO11n (ONNX) running in the browser via onnxruntime-web (WASM)
  lib/hazards.ts      Safety Shield taxonomy and advice
  lib/routing.ts      Capacity-constrained Orienteering solver
  screens/Impact.tsx  Impact dashboard
server/
  detect.ts     Claude (claude-opus-5-5) vision + JSON-schema structured output
                → {items: [{material, count, box, confidence}], hazards: [...], summary}
ml/             Dataset survey, YOLO conversion, training and counting-accuracy evaluation
```

**AI pipeline.** The server sends the photo to Claude with a strict JSON schema, so the response always parses into typed materials, boxes and hazards. With no API key or no network, the app falls back to a **YOLO11n model we trained ourselves** on 10,323 public images (TACO, Drinking Waste and others; see [ml/DATASETS.md](ml/DATASETS.md)). It runs entirely in the browser in about 0.2–0.3 s.

**Honest limitations.** The on-device model is good at small scenes (1–4 items: 90% of images counted within ±10%). It badly under-counts dense real-world piles; see [ml/README.md](ml/README.md). For accurate pile counting, run the server with a Claude API key. Prices, partners and pilot numbers in the demo are **illustrative**.

## Run it

```bash
npm install
npm run dev            # web on :5173, API on :8787
npm run check          # typecheck + translations + tests + build
npm run bench:route    # route optimizer benchmark
```

- Real AI detection: copy `.env.example` to `.env` and set `ANTHROPIC_API_KEY`. Without a key, the app still works with on-device AI, sample photos and manual entry.
- Production: `npm run build && npm start` (one server for web + API).
- Static hosting (Vercel/Netlify): `vercel.json` and `netlify.toml` are included. The app detects that there is no API and uses on-device AI.

## 3-minute demo path

Easiest: press **▶ Guided demo · 2 min** (left panel on desktop; role picker or *Me* tab on mobile). Manual path:

1. **Household** → camera → pick a sample photo → the AI boxes and prices each item. With the Claude server, any sample works well. With on-device AI only, use **"Đống máy tính cũ"** (old computers) or take a photo of 1–4 bottles or cans.
2. On the result screen, scroll to **Safety Shield** → flag *Broken glass* → read the prep advice.
3. **Post for collectors** → *Donate* → about 7 s later a collector claims it (simulated).
4. Switch to **Collector** → zoom into a hotspot → tap a ⚠️ pin to see the warning → **Suggest optimal route** → *Start* → the warning is read aloud at that stop.
5. Open **🌍 Impact** → drag the households slider.
6. **Partner** → EPR progress → export CSV.

## Team & license

Built for **SLAY HACKS 2026** and **Arbiter Hacks V1 (Rethinking Waste)**. Sample photos come from Wikimedia Commons ([credits](public/samples/CREDITS.md)).
