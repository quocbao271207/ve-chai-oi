## Inspiration

In Vietnam, recycling runs on people, not bins. *Ve chai* collectors, mostly middle-aged women, walk or cycle through neighbourhoods calling *"ve chai đây!"* and buy bottles, cans and cardboard by the kilo. They are the reason a lot of plastic never reaches landfill, yet they work **without gloves, insurance or information**. They never know which home has scrap, or whether a bag hides broken glass or a needle.

Households, meanwhile, throw away scrap that is worth money, simply because nobody tells them its value. Huế alone produces 10–12 tonnes of plastic and plastic-bag waste a day.

We didn't want another "sort your trash" app. We wanted **practical humanitarianism**: make the people already doing the work earn more, get hurt less and keep their dignity, and measure every one of those claims.

## What it does

**For households**
- 📸 **Snap & price.** One photo, and the AI boxes every item, classifies it into 10 materials and puts a live price tag on each.
- 🛡️ **Safety Shield.** The same photo flags **broken glass, sharp metal, needles, gas canisters, swollen batteries and chemicals**. The household confirms and gets one line of packing advice. Batteries are never routed to a collector.
- 🚚 **Post or drop off.** Donate or sell to a collector. The public map shows only a ~150 m circle, and the exact address unlocks after a collector accepts. Households can also take the pile to a partner yard and compare prices.
- 🤲 **Kindness Fund.** Green Seeds (points) can be given to a fund that a sponsoring brand converts into cut-resistant gloves, raincoats, health check-ups and accident insurance for collectors. Giving never lowers the giver's own rewards.

**For collectors**
- 🗺️ Hotspot map by value, with ⚠️ pins on posts that have hazards.
- 🧭 **Optimal route**: a capacity-constrained Orienteering solver picks *which* homes and *in what order* for the most income within the time and load the collector has, ending at the best-paying yard. **+62.6% income vs. "nearest house first"** across 550 random scenarios.
- 🔊 Voice read-out of the next stop and its safety warning, a large-text mode for older eyes, and co-op team mode.

**For cities and packaging brands**
- 🏢 QR-verified recycling data for EPR (Vietnam's Decree 05/2025 recycling quotas), a traceability log and CSV export.
- 🌍 An Impact page: tonnes recycled, CO₂ avoided, collector income, safety warnings, and a scale-up projection with every assumption shown.

## How we built it

- **Frontend:** React 19, Vite, Tailwind v4, Zustand, React-Leaflet, Motion. It's an installable **offline-first PWA**: a service worker pre-caches the app, the ONNX model and the WASM runtime. It's bilingual (VI/EN) and has a ▶ 2-minute guided demo.
- **Cloud AI:** an Express endpoint calls **Claude vision** with a strict JSON schema (`items[{material, count, box, confidence}]`, `hazards[]`, `summary`), validated with Zod, rate-limited per IP.
- **On-device AI:** we converted 10,323 public images (TACO, Drinking Waste, Garbage, GIZ e-waste, Open Images) to YOLO format, generated 3,300 synthetic "pile" images, and trained **YOLO11** first on CPU, then on an NVIDIA A100. The final YOLO11s model runs in the browser via **onnxruntime-web** in about 1 s per photo on a laptop.
- **Counting accuracy, measured honestly:** we choose the model and its per-class thresholds on one half of the validation set and report on the other half. Today **90.5% of held-out images are counted within ±10%** (up from 82.3% → 87.0% on CPU), with piles at 74.4% (from 55.8%). The browser output matches our Python evaluation on 16 of 16 test images.
- **Routing:** greedy insertion by marginal income per minute plus 2-opt, tried against every partner yard as the end point, and never worse than the baseline. Real street geometry comes from OSRM/OpenStreetMap.
- **Trust:** QR handover, approximate public locations, perceptual-hash duplicate-photo detection.
- **Engineering:** 32 unit tests, a reproducible route benchmark and counting lab, and GitHub Actions CI on every push.

## AI in action: one photo in, structured data out

**Input:** a household photo of a scrap pile.
**Output (Claude vision, strict JSON schema; illustrative example):**

```json
{
  "summary": "A bag with 12 PET bottles, 5 aluminium cans and a broken glass jar.",
  "items": [
    { "material": "pet",   "count": 12, "box": [102, 340, 610, 880], "confidence": 0.86 },
    { "material": "can",   "count": 5,  "box": [640, 410, 905, 760], "confidence": 0.81 },
    { "material": "glass", "count": 1,  "box": [300, 120, 470, 330], "confidence": 0.74 }
  ],
  "hazards": ["broken_glass"]
}
```

The app turns this into a price per material (yard price × typical weight), kilograms, CO₂ avoided and Green Seeds, plus the Safety Shield warning that travels with the post to the collector. Offline, the in-browser YOLO model returns the same items (one box per object), and the household can correct any count.

## Environmental benefit and limitations

- **Benefit:** recyclables that would be binned are kept and sold, and hazardous items (batteries, aerosols, chemicals) are routed to take-back points instead of household trash. At 10,000 households, the app's projection is about **1,000 t recycled and 1,700 t CO₂e avoided per year**. Assumptions (8 kg per household per month from pilot data, per-material recycling factors) are shown in the app.
- **Limitations:** the on-device model still under- or over-counts dense, occluded piles (piles are its weakest case), so prices are estimates and users can always correct them. Prices, partners and pilot numbers in the demo are illustrative. A real pilot is needed to validate the income and CO₂ figures.

## Built during the hackathon

Development started on **10 Nov 2026**. Everything was built during the event period: the app, the AI pipeline, model training (CPU, then GPU), the route optimizer and benchmark, Safety Shield, Kindness Fund, tests/CI and this submission. The public git history starts on 18 Nov 2026.

## Challenges we ran into

- **Counting dense piles.** Public datasets mostly show one item per photo. Synthetic piles, higher resolution (416 → 512 → 640 px), per-class thresholds and a larger YOLO11s trained on an A100 took us from 74.8% to 90.5%, but dense, occluded piles are still the hardest case. So the app always lets people correct the count, and online it falls back to Claude.
- **Leak-free evaluation across machines.** When we moved training to a GPU server, we rebuilt the dataset there and forced the exact same validation split (a manifest of 1,943 images) so no test image could leak into training.
- **Privacy vs. logistics.** Collectors need an address, and households don't want strangers knowing where they live. We use fuzzy public circles and unlock the address only when a collector accepts.

## Accomplishments that we're proud of

- A complete three-sided product (household, collector, partner) that works **offline on a cheap Android phone**.
- AI used to **protect workers**, not just to sort waste: Safety Shield plus the Kindness Fund.
- Every headline number (route gain, counting accuracy, offline mode) is backed by a script anyone can re-run.

## What we learned

Recycling in Vietnam is a livelihood. The most useful "waste tech" makes the people already doing the work faster, safer and better paid, and proves it with measurements, not adjectives.

## What's next

- An opt-in "teach the AI" loop with real Huế photos to fix dense-pile counting.
- A pilot with a Huế collector co-op and the ward Women's Union, and the first brand-sponsored Kindness Fund round.
- Multi-device sync (Supabase/Postgres + PostGIS) and a Zalo channel for households who won't install an app.

*Prices, partners and pilot numbers in the demo are illustrative. Sample photos come from Wikimedia Commons (credits in the repo).*
