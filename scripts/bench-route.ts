// Đo bộ tối ưu lộ trình so với cách đi "nhà gần nhất trước" (cách người thu gom thường đi khi chưa có app).
// Chạy: npm run bench:route   → in bảng tóm tắt + ghi docs/route-benchmark.json
import fs from "node:fs";
import path from "node:path";
import { baselineRoute, planRoute } from "../src/lib/routing";
import { BUYERS, rng, seedPosts } from "../src/lib/seed";
import { REGION } from "../src/lib/region";
import type { Post, Vehicle } from "../src/lib/types";

const SCENARIOS = Number(process.argv[2] ?? 600);
const r = rng(20261118);
const all = seedPosts(Date.UTC(2026, 10, 18, 3));
const yards = BUYERS.filter((b) => b.partner && b.accepts.length >= 6);
const VEH: Vehicle[] = ["walk", "bike", "cart"];
const BUDGETS = [45, 60, 90, 120, 180];

type Row = { vehicle: Vehicle; budget: number; posts: number; opt: number; base: number; optKgPerKm: number; baseKgPerKm: number; ms: number };
const rows: Row[] = [];

for (let i = 0; i < SCENARIOS; i++) {
  // Một buổi sáng ngẫu nhiên: tập bài đăng khác, giá trị khác, điểm xuất phát khác.
  const posts: Post[] = all
    .filter(() => r() < 0.45 + r() * 0.5)
    .map((p) => ({ ...p, mode: r() < 0.5 ? "donate" : "sell", value: Math.round(p.value * (0.4 + r() * 1.8)), kg: p.kg * (0.6 + r() * 0.9) }));
  const area = REGION.areas[Math.floor(r() * REGION.areas.length)];
  const start: [number, number] = [area.center[0] + (r() - 0.5) * 0.01, area.center[1] + (r() - 0.5) * 0.01];
  const vehicle = VEH[i % VEH.length];
  const budget = BUDGETS[Math.floor(r() * BUDGETS.length)];
  const input = { start, posts, buyers: yards, vehicle, budgetMin: budget };
  const t0 = performance.now();
  const opt = planRoute(input);
  const ms = performance.now() - t0;
  const base = baselineRoute(input);
  if (!opt && !base) continue;
  rows.push({
    vehicle,
    budget,
    posts: posts.length,
    opt: opt?.gain ?? 0,
    base: base?.gain ?? 0,
    optKgPerKm: opt ? opt.kg / (opt.distanceM / 1000) : 0,
    baseKgPerKm: base ? base.kg / (base.distanceM / 1000) : 0,
    ms,
  });
}

const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
const median = (xs: number[]) => {
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
};
const pct = (x: number) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(1)}%`;

function summarize(rs: Row[]) {
  const withBase = rs.filter((x) => x.base > 0);
  return {
    scenarios: rs.length,
    totalUplift: sum(rs.map((x) => x.opt)) / Math.max(1, sum(rs.map((x) => x.base))) - 1,
    medianUplift: median(withBase.map((x) => x.opt / x.base - 1)),
    winOrTie: rs.filter((x) => x.opt >= x.base).length / rs.length,
    strictlyBetter: rs.filter((x) => x.opt > x.base).length / rs.length,
    kgPerKmOpt: median(rs.map((x) => x.optKgPerKm)),
    kgPerKmBase: median(rs.map((x) => x.baseKgPerKm)),
    p95ms: [...rs.map((x) => x.ms)].sort((a, b) => a - b)[Math.floor(rs.length * 0.95)],
  };
}

const overall = summarize(rows);
const byVehicle = Object.fromEntries(VEH.map((v) => [v, summarize(rows.filter((x) => x.vehicle === v))]));

console.log(`\nRoute optimizer vs nearest-neighbour baseline — ${overall.scenarios} random scenarios (Huế seed data)\n`);
console.log("vehicle   scenarios  income uplift (total)  median uplift  ≥ baseline  p95 time");
for (const [v, s] of [["ALL", overall] as const, ...Object.entries(byVehicle)])
  console.log(
    `${v.padEnd(9)} ${String(s.scenarios).padStart(9)}  ${pct(s.totalUplift).padStart(21)}  ${pct(s.medianUplift).padStart(13)}  ${(s.winOrTie * 100).toFixed(0).padStart(9)}%  ${s.p95ms.toFixed(1).padStart(6)}ms`,
  );

const out = path.resolve(import.meta.dirname, "../docs/route-benchmark.json");
fs.writeFileSync(out, JSON.stringify({ generatedAt: new Date().toISOString(), seed: 20261118, overall, byVehicle }, null, 2));
console.log(`\nSaved ${path.relative(process.cwd(), out)}`);
