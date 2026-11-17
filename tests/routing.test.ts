import { test } from "node:test";
import assert from "node:assert/strict";
import { VEHICLES, assignTeam, baselineRoute, collectorGain, hotspots, planRoute, type PlanInput } from "../src/lib/routing";
import { BUYERS, seedPosts } from "../src/lib/seed";
import { REGION } from "../src/lib/region";
import type { Vehicle } from "../src/lib/types";

const NOW = Date.UTC(2026, 10, 18, 3);
const posts = seedPosts(NOW);
const yards = BUYERS.filter((b) => b.partner && b.accepts.length >= 6);
const start = REGION.center;

const scenarios: PlanInput[] = (["walk", "bike", "cart"] as Vehicle[]).flatMap((vehicle) =>
  [45, 90, 180].map((budgetMin) => ({ start, posts, buyers: yards, vehicle, budgetMin })),
);

test("seed data is deterministic and non-trivial", () => {
  assert.ok(posts.length >= 40, `expected ≥40 seed posts, got ${posts.length}`);
  assert.deepEqual(seedPosts(NOW).map((p) => p.id), posts.map((p) => p.id));
  assert.ok(yards.length >= 2);
});

for (const s of scenarios) {
  test(`planRoute respects time budget and vehicle capacity (${s.vehicle}, ${s.budgetMin}min)`, () => {
    const plan = planRoute(s);
    assert.ok(plan, "expected a plan");
    assert.ok(plan.durationMin <= s.budgetMin + 1e-6, `duration ${plan.durationMin} > budget ${s.budgetMin}`);
    assert.ok(plan.kg <= VEHICLES[s.vehicle].capKg + 1e-6, `load ${plan.kg} > cap`);
    assert.equal(new Set(plan.order.map((p) => p.id)).size, plan.order.length, "a stop is visited twice");
    assert.equal(plan.gain, plan.order.reduce((a, p) => a + collectorGain(p), 0));
  });

  test(`planRoute earns at least as much as nearest-neighbour baseline (${s.vehicle}, ${s.budgetMin}min)`, () => {
    const opt = planRoute(s)!;
    const base = baselineRoute(s);
    if (!base) return;
    assert.ok(base.durationMin <= s.budgetMin + 1e-6, "baseline must respect the same budget");
    assert.ok(opt.gain >= base.gain, `optimizer ${opt.gain} < baseline ${base.gain}`);
  });
}

test("planRoute returns null when nothing is reachable", () => {
  assert.equal(planRoute({ start, posts: [], buyers: yards, vehicle: "bike", budgetMin: 90 }), null);
});

test("planRoute skips posts heavier than the vehicle can carry", () => {
  const heavy = posts.map((p) => ({ ...p, kg: 999 }));
  assert.equal(planRoute({ start, posts: heavy, buyers: yards, vehicle: "walk", budgetMin: 180 }), null);
});

test("hotspots cover each post at most once and are sorted by gain", () => {
  const hs = hotspots(posts);
  const ids = hs.flatMap((h) => h.posts.map((p) => p.id));
  assert.equal(new Set(ids).size, ids.length);
  for (let i = 1; i < hs.length; i++) assert.ok(hs[i - 1].gain >= hs[i].gain);
  assert.ok(hs.every((h) => h.heat > 0 && h.heat <= 1));
});

test("assignTeam never exceeds a member's capacity and assigns a post once", () => {
  const members = [
    { id: "a", base: start, vehicle: "walk" as Vehicle },
    { id: "b", base: REGION.areas[3].center, vehicle: "bike" as Vehicle },
    { id: "c", base: REGION.areas[1].center, vehicle: "cart" as Vehicle },
  ];
  const plans = assignTeam(posts, members);
  const ids = plans.flatMap((p) => p.posts.map((x) => x.id));
  assert.equal(new Set(ids).size, ids.length);
  for (const pl of plans) {
    const m = members.find((x) => x.id === pl.memberId)!;
    assert.ok(pl.kg <= VEHICLES[m.vehicle].capKg + 1e-6);
  }
});
