# Devpost write-up: SLAY HACKS 2026

> SLAY HACKS is a global AI hackathon for students and beginners. Its published criteria put the most weight on **Innovation & Creativity** (25–30%; the page is inconsistent, so verify), alongside real-world usefulness, technical execution and presentation. This draft leads with what's *original*.

**Project name:** Ve Chai Ơi!
**Tagline:** One photo turns a pile of "trash" into a price tag, a safety warning for the waste picker, and a route that earns her more.

**Built with:** react, typescript, claude, anthropic-api, yolo, onnxruntime-web, leaflet, openstreetmap, osrm, express, tailwindcss, vite, web-speech-api, pwa

---

## Inspiration

Every Vietnamese kid knows the call "ve chai đâyyy!": the scrap collector cycling past, buying bottles and cans by the kilo. These women are the real recycling system of Vietnam. Yet households still bin valuable scrap, and collectors reach into bags with no idea what's inside. We asked: **what if one photo could fix both problems?**

## What it does

1. **📸 Snap & price.** The AI boxes every bottle, can and box in your photo and pins a **price tag per material**, like a shop label floating over your trash. You get the total in đồng, kilograms and CO₂ avoided.
2. **🛡️ Safety Shield.** The same AI pass spots **broken glass, needles, gas canisters, swollen batteries and chemicals**. The collector sees a ⚠️ pin on her map and *hears* the warning read aloud before she arrives.
3. **🗺️ Smart route.** For collectors, we solve a capacity-constrained **Orienteering Problem**: which houses to visit, in which order, so she earns the most in 90 minutes without overloading her bicycle. Benchmarked at **+62.6% income** over "go to the nearest house" across 550 random scenarios.
4. **🌱 Fun that can't be faked.** Green Seeds, a growing tree, badges and weekly streaks. Points only land when the collector **scans the handover QR**, and reused photos are caught by image hashing.
5. **🌍 Impact dashboard.** Tonnes recycled, CO₂ avoided, money to collectors, and a slider that projects city-wide impact.

## What makes it creative

- **AI for the worker, not just the waste.** Most recycling apps classify trash. We use the same vision call to *protect the human* who picks it up.
- **Two AIs, zero dead ends.** Claude vision on the server (structured JSON output) plus **our own YOLO11n model running inside the browser** (ONNX + WASM, about 0.25 s). A service worker caches everything, so with no key and no signal it still works. We tested this with the server switched off.
- **Proof, not promises.** 32 unit tests, a reproducible route benchmark and CI on every push.
- **Designed for 50-year-old users.** Voice read-out, big buttons, a team mode where the co-op leader assigns all orders with one tap, and privacy circles instead of exact addresses on the public map.

## How we built it

React 19, Vite, Tailwind v4, Zustand, React-Leaflet and Motion on the front end. Express + Claude (`claude-opus-5-5`) with a strict JSON schema on the server. We trained YOLO11n on 10,323 public images plus 3,300 synthetic "pile" images and exported it to ONNX. The route solver uses greedy insertion + 2-opt on real streets from OSRM. The app is fully bilingual (VI/EN) and installable as a PWA.

## Challenges

- Public datasets show one bottle per photo, but real life is a heap. Synthetic piles cut our counting error on piles from 12.1 to 3.1 items/image. Real dense heaps are still hard for the tiny on-device model, so the app sends them to Claude when online.
- Keeping gamification honest: every point needs a second person's QR scan.

## What we learned

A good hack doesn't have to replace people. It can give the people already doing the work superpowers.

## What's next

An opt-in "teach the AI" loop with real Huế photos, brand recognition for packaging sponsors, and a pilot with a local collector co-op.

---
**Try it:** https://ve-chai-oi.vercel.app · **Code:** https://github.com/quocbao271207/ve-chai-oi · **Video:** _YouTube URL_
