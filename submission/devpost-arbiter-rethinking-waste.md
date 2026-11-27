# Devpost write-up: Arbiter Hacks V1, "Rethinking Waste" track

> Paste each section into the matching Devpost field. The published Theme rubric weights, as read by other teams (please verify on the official page): Impact on Waste Problem 35%, Technical Execution 25%, Feasibility & Deployability 20%, Presentation & Demo 20%. This draft is ordered to hit those weights.

**Project name:** Ve Chai Ơi!
**Tagline (≤ 200 chars):** Snap a photo of your recyclables: AI prices the pile, warns waste pickers about broken glass and needles before pickup, and plans their most profitable route.

**Built with:** react, typescript, vite, tailwindcss, zustand, leaflet, openstreetmap, osrm, express, claude, anthropic-api, yolo, onnx, onnxruntime-web, python, ultralytics, web-speech-api, pwa

---

## Inspiration

In Vietnam, recycling mostly runs on people, not bins. *Ve chai* collectors, mostly middle-aged women, walk or cycle through neighbourhoods calling out "ve chai đây!" to buy bottles, cans and cardboard by the kilo. In Huế, where we focused, three tech-enabled collector co-ops already exist, but households still throw away sellable scrap because they don't know what it's worth or who will take it. Collectors still grab bags without knowing whether there's broken glass or a syringe inside.

We didn't want another "sort your trash" app. We wanted to make the existing human recycling network **earn more, waste less and get hurt less**.

## What it does

**For households:**
- **Snap & price.** Take one photo and the AI boxes every item, classifies it into 10 materials and puts a live price tag on each material. You see the total value, kilograms and CO₂ avoided.
- **Safety Shield.** The AI also flags **broken glass, sharp metal, needles, gas canisters, swollen batteries and chemicals**. The household confirms and gets one-line prep advice ("tape both battery terminals"). Hazardous items such as batteries are never routed to a collector, only to a take-back point.
- **Post or drop off.** Donate or sell to a collector. The public map shows only a ~150 m fuzzy circle, and the exact address unlocks after a collector claims the post. You can also take the pile to a partner yard and compare yard prices for *your exact pile*.

**For collectors:**
- **Hotspot map** of posts by estimated value, with ⚠️ pins on posts that have hazards.
- **Optimal route.** A capacity-constrained Orienteering solver chooses *which* posts and *what order* to maximise income within a time budget and the vehicle's load (walking 15 kg, bicycle 40 kg, cargo tricycle 150 kg), ending at the best-paying yard. Routes follow real streets from OSRM/OpenStreetMap. **Benchmarked at +62.6% income vs. "nearest house first"** over 550 random scenarios, and the app shows the gain for each route.
- **Voice read-out** for the next stop, including the safety warning.

**For cities and packaging brands:**
- **Impact and EPR dashboard** showing tonnes recycled, CO₂ avoided, collector income and progress toward Vietnam's mandatory recycling rates (Decree 05/2025), with a CSV traceability log.

**Anti-greenwashing by design:** points and recycling numbers only count after a collector or yard **scans the handover QR**, and reused photos are caught by perceptual hashing.

## Impact on the waste problem

- **Diverts recyclables from landfill.** Huế produces 10–12 tonnes of plastic and plastic-bag waste per day. Showing people the price of their pile turns "trash" into something worth keeping.
- **Raises waste-picker income, by a measured amount.** With the same time and the same load, our route planner earns **+62.6%** more than the nearest-house-first strategy collectors use today (walking +72.8%, bicycle +72.4%, cargo trike +52.1%; 550 random scenarios on Huế data; reproducible with `npm run bench:route`). Our pilot model averages around 8 kg of recyclables per household per month. Our scale-up projection (shown in-app with all assumptions) for 10,000 households is about **1,000 tonnes recycled, about 1,700 t CO₂e avoided, and about ₫6.7 billion (≈ US$260k) to collectors per year**.
- **Protects the people doing the work.** Hazard warnings reach the collector *before* they touch the bag. That's a risk no recycling app we found addresses.
- **Fixes the hardest sorting category.** Batteries and other household hazardous waste are filtered out of pickups and sent to take-back points.

## How we built it

- **Frontend:** React 19 + Vite + Tailwind v4, Zustand state, React-Leaflet maps, Motion animations. It's a bilingual (VI/EN) installable PWA with route-level code splitting.
- **Cloud AI:** Express endpoint → **Claude vision (claude-opus-5-5)** with a strict **JSON-schema structured output** (`items[{material, count, box, confidence}]`, `hazards[]`, `summary`), validated again with Zod.
- **On-device AI:** we surveyed public datasets (TACO, Drinking Waste, Roboflow, pLitterStreet) and converted **10,323 images** to YOLO format. We built 3,300 synthetic "pile" images from object cut-outs and trained **YOLO11n**, then exported it to ONNX (10 MB). It runs in the browser with **onnxruntime-web (WASM)** in about 0.2–0.3 s, so the app still works offline or without an API key.
- **Routing:** greedy insertion by marginal income per minute, then 2-opt, tried against every partner yard as the end point.
- **Trust:** QR handover, approximate public locations and aHash duplicate-photo detection.
- **Offline-first:** a service worker pre-caches the app, the ONNX model and the WASM runtime. We verified that the production build loads and runs detection with the server switched off.
- **Engineering:** 32 unit tests (route time and capacity limits, pricing, points, hazard parsing, privacy radius, duplicate detection), a reproducible benchmark, and GitHub Actions CI.

## Feasibility & deployability

- It runs today as a static PWA (no server needed) with on-device AI, and **keeps working without signal**, which matters for collectors on prepaid data.
- Judges and new users get a **▶ guided 2-minute demo** across all three roles. Add one API key and a tiny Express server to get Claude-quality detection.
- It plugs into an existing network: Huế's collector co-ops, partner scrap yards, and EPR-obligated brands who need verified data and can fund rewards.
- Cost: one Claude call per photo (we use low effort and a compact schema). On-device inference is free.
- Switching cities means editing `src/lib/region.ts` and the price board.

## Challenges we ran into

- **Counting dense piles.** Public datasets are mostly one item per photo. Synthetic piles cut our counting error on piles from 12.1 to 3.1 items/image, but it **still under-counts real dense piles**, so we route those to Claude vision and say so openly.
- **Privacy vs. logistics.** Collectors need an address and households don't want strangers knowing where they live. We settled on fuzzy public circles plus unlock-on-claim.
- **Gamification without fraud.** We tie every point to a QR scan by a second party.

## Accomplishments we're proud of

- A complete three-sided product (household, collector, partner) that works offline.
- A real trained detector running in the browser, plus an evaluation harness that measures *counting* error, not just mAP.
- Safety Shield: AI used to protect workers, not only to sort waste.

## What we learned

Recycling in Vietnam is a livelihood. The best "waste tech" makes the people already doing the work faster, safer and better paid.

## What's next

- Collect labelled real piles from Huế users (an opt-in "teach the AI" loop) and retrain at 640 px.
- Multi-device sync (Supabase/Postgres + PostGIS + Realtime).
- Brand recognition on packaging for EPR-sponsored challenges.
- A pilot with a Huế collector co-op.

---
**Try it:** https://ve-chai-oi.vercel.app · **Code:** https://github.com/quocbao271207/ve-chai-oi · **Video:** _YouTube URL_
