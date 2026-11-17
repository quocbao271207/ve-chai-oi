import { test } from "node:test";
import assert from "node:assert/strict";
import { MATERIALS, isCollectable, unitPrice, valuate } from "../src/lib/materials";
import { BONUS, computePoints, streakWeeks, weekKey } from "../src/lib/gamification";
import { HAZARDS, hasSevere, parseHazards } from "../src/lib/hazards";
import { fuzz, haversine } from "../src/lib/geo";
import { hamming, isNearDuplicate } from "../src/lib/imagehash";

test("valuate sums value, weight and CO₂ per material", () => {
  const v = valuate({ can: 10, pet: 5 });
  const expected = MATERIALS.can.pricePerKg * MATERIALS.can.avgKg * 10 + MATERIALS.pet.pricePerKg * MATERIALS.pet.avgKg * 5;
  assert.equal(v.value, Math.round(expected));
  assert.equal(v.count, 15);
  assert.equal(v.kinds, 2);
  assert.ok(Math.abs(v.kg - (0.014 * 10 + 0.022 * 5)) < 1e-9);
  assert.ok(v.co2 > 0);
});

test("valuate honours a yard's price board", () => {
  const board = { can: 40000 };
  assert.ok(valuate({ can: 10 }, board).value > valuate({ can: 10 }).value);
  assert.equal(unitPrice("can", board), 40000 * MATERIALS.can.avgKg);
});

test("take-back and hazardous materials are worth 0 and batteries never go to collectors", () => {
  assert.equal(valuate({ tetra: 20, battery: 5 }).value, 0);
  assert.equal(isCollectable("battery"), false);
  assert.equal(isCollectable("can"), true);
});

test("points: donate +20%, drop-off +30%, challenge multiplier, first-of-week bonus", () => {
  const items = { can: 10 }; // 30 base points
  assert.equal(computePoints(items, { mode: "sell" }).total, 30);
  assert.equal(computePoints(items, { mode: "donate" }).total, 30 + Math.round(30 * BONUS.donate));
  assert.equal(computePoints(items, { mode: "dropoff" }).total, 30 + Math.round(30 * BONUS.dropoff));
  const ch = { id: "x", material: "can" as const, multiplier: 2, title: "", target: 30, blurb: "" };
  assert.equal(computePoints(items, { mode: "sell", challenge: ch }).challenge, 30);
  assert.equal(computePoints(items, { mode: "sell", weekFirst: true }).weekFirst, BONUS.weekFirst);
});

test("weekly streak counts consecutive weeks and tolerates an inactive current week", () => {
  const now = Date.UTC(2026, 10, 18, 5);
  const W = 7 * 86400000;
  const weeks = [now - W, now - 2 * W, now - 3 * W].map(weekKey);
  assert.equal(streakWeeks(weeks, now), 3);
  assert.equal(streakWeeks([weekKey(now), ...weeks], now), 4);
  assert.equal(streakWeeks([weekKey(now - 3 * W)], now), 0);
});

test("parseHazards keeps only known, unique hazard ids", () => {
  assert.deepEqual(parseHazards(["needle", "needle", "laser", 3, "broken_glass"]), ["needle", "broken_glass"]);
  assert.deepEqual(parseHazards(undefined), []);
  assert.deepEqual(parseHazards("needle"), []);
});

test("severe hazards are flagged; every hazard has collector + prep advice", () => {
  assert.equal(hasSevere(["broken_glass"]), false);
  assert.equal(hasSevere(["broken_glass", "needle"]), true);
  for (const h of Object.values(HAZARDS)) {
    assert.ok(h.collector.length > 10 && h.prep.length > 10, h.id);
  }
});

test("fuzz hides the exact location but stays within the privacy radius, deterministically", () => {
  const p: [number, number] = [16.4637, 107.5909];
  const a = fuzz(p, "post-1");
  assert.deepEqual(fuzz(p, "post-1"), a);
  const d = haversine(p, a);
  assert.ok(d >= 69 && d <= 141, `fuzzed ${d}m — must be far enough to hide the house, close enough to plan`);
  assert.notDeepEqual(fuzz(p, "post-2"), a);
});

test("image hash duplicate detection uses Hamming distance", () => {
  const h1 = "f0f0f0f0f0f0f0f0";
  const h2 = "f0f0f0f0f0f0f0f1"; // 1 bit away
  const h3 = "0f0f0f0f0f0f0f0f";
  assert.equal(hamming(h1, h1), 0);
  assert.equal(hamming(h1, h2), 1);
  assert.equal(isNearDuplicate(h2, [{ h: h1 }]), true);
  assert.equal(isNearDuplicate(h3, [{ h: h1 }]), false);
});
