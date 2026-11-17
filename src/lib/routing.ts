import { centroid, haversine, streetDistance, type LatLng } from "./geo";
import type { Buyer, Post, Vehicle } from "./types";

export const VEHICLES: Record<Vehicle, { label: string; emoji: string; kmh: number; capKg: number; profile: string }> = {
  walk: { label: "Đi bộ / gánh", emoji: "🚶‍♀️", kmh: 4, capKg: 15, profile: "routed-foot" },
  bike: { label: "Xe đạp", emoji: "🚲", kmh: 10, capKg: 40, profile: "routed-bike" },
  cart: { label: "Xe ba gác", emoji: "🛺", kmh: 8, capKg: 150, profile: "routed-bike" },
};

export const STOP_MIN = 4;

/** Thu nhập ước tính của người thu gom từ 1 điểm: đồ tặng → trọn giá vựa; đồ bán → chênh lệch ~30%. */
export const collectorGain = (p: Pick<Post, "mode" | "value">) => Math.round(p.mode === "donate" ? p.value : p.value * 0.3);

export interface PlanInput {
  start: LatLng;
  posts: Post[];
  buyers: Buyer[];
  vehicle: Vehicle;
  budgetMin: number;
}

export interface Plan {
  order: Post[];
  end: Buyer;
  distanceM: number;
  durationMin: number;
  gain: number;
  kg: number;
  skipped: number;
}

function routeLen(start: LatLng, pts: LatLng[], end: LatLng) {
  let d = 0,
    prev = start;
  for (const p of pts) {
    d += streetDistance(prev, p);
    prev = p;
  }
  return d + streetDistance(prev, end);
}

function twoOpt(start: LatLng, route: Post[], end: LatLng) {
  let best = route.slice();
  let bestLen = routeLen(start, best.map((p) => p.exact), end);
  let improved = true;
  while (improved) {
    improved = false;
    for (let i = 0; i < best.length - 1; i++)
      for (let k = i + 1; k < best.length; k++) {
        const cand = [...best.slice(0, i), ...best.slice(i, k + 1).reverse(), ...best.slice(k + 1)];
        const len = routeLen(start, cand.map((p) => p.exact), end);
        if (len + 1 < bestLen) {
          best = cand;
          bestLen = len;
          improved = true;
        }
      }
  }
  return best;
}

/**
 * Bài toán Orienteering có ràng buộc tải trọng: chọn TẬP điểm + THỨ TỰ đi sao cho thu nhập lớn nhất
 * trong quỹ thời gian, kết thúc tại một vựa để bán. Heuristic: chèn tham lam theo (thu nhập / thời gian tăng thêm) + 2-opt.
 */
export function planRoute({ start, posts, buyers, vehicle, budgetMin }: PlanInput): Plan | null {
  const v = VEHICLES[vehicle];
  const mPerMin = (v.kmh * 1000) / 60;
  const reach = (budgetMin * mPerMin) / 2;
  const cands = posts.filter((p) => haversine(start, p.exact) < reach && p.kg <= v.capKg);
  let best: Plan | null = null;

  for (const end of buyers) {
    const route: Post[] = [];
    const left = new Set(cands);
    let kgSum = 0;
    const timeOf = (r: Post[]) => routeLen(start, r.map((p) => p.exact), end.pos) / mPerMin + r.length * STOP_MIN;

    for (let round = 0; round < 2; round++) {
      while (true) {
        let pick: { p: Post; at: number; score: number } | null = null;
        const baseT = timeOf(route);
        for (const p of left) {
          if (kgSum + p.kg > v.capKg) continue;
          for (let at = 0; at <= route.length; at++) {
            const r = [...route.slice(0, at), p, ...route.slice(at)];
            const t = timeOf(r);
            if (t > budgetMin) continue;
            const score = collectorGain(p) / Math.max(0.5, t - baseT);
            if (!pick || score > pick.score) pick = { p, at, score };
          }
        }
        if (!pick) break;
        route.splice(pick.at, 0, pick.p);
        left.delete(pick.p);
        kgSum += pick.p.kg;
      }
      const opt = twoOpt(start, route, end.pos);
      route.splice(0, route.length, ...opt);
    }
    if (!route.length) continue;
    const gain = route.reduce((a, p) => a + collectorGain(p), 0);
    const distanceM = routeLen(start, route.map((p) => p.exact), end.pos);
    const plan: Plan = {
      order: route,
      end,
      distanceM,
      durationMin: distanceM / mPerMin + route.length * STOP_MIN,
      gain,
      kg: kgSum,
      skipped: cands.length - route.length,
    };
    if (!best || plan.gain > best.gain || (plan.gain === best.gain && plan.durationMin < best.durationMin)) best = plan;
  }
  // Heuristic chèn tham lam đôi khi thua cách đi "nhà gần nhất" (~1–2% kịch bản trong benchmark):
  // lấy phương án tốt hơn để không bao giờ kém cách người thu gom vẫn đi.
  const base = baselineRoute({ start, posts, buyers, vehicle, budgetMin });
  if (base && (!best || base.gain > best.gain)) best = base;
  return best;
}

/**
 * Mốc so sánh — cách người thu gom thường đi khi chưa có app: tới nhà GẦN NHẤT tiếp theo (không biết
 * nhà nào nhiều tiền hơn), dừng khi hết giờ hoặc đầy xe, rồi bán ở vựa gần điểm cuối nhất.
 * Cùng ràng buộc thời gian/tải trọng với planRoute để so sánh công bằng.
 */
export function baselineRoute({ start, posts, buyers, vehicle, budgetMin }: PlanInput): Plan | null {
  const v = VEHICLES[vehicle];
  const mPerMin = (v.kmh * 1000) / 60;
  if (!buyers.length) return null;
  const nearestBuyer = (p: LatLng) => buyers.reduce((b, x) => (streetDistance(p, x.pos) < streetDistance(p, b.pos) ? x : b));
  const left = new Set(posts.filter((p) => p.kg <= v.capKg));
  const order: Post[] = [];
  let cur = start,
    dist = 0,
    kgSum = 0;
  while (left.size) {
    let next: Post | null = null;
    for (const p of left) if (!next || streetDistance(cur, p.exact) < streetDistance(cur, next.exact)) next = p;
    if (!next) break;
    left.delete(next);
    if (kgSum + next.kg > v.capKg) continue; // xe đầy với nhà này → bỏ qua, thử nhà gần kế tiếp
    const leg = streetDistance(cur, next.exact);
    const finish = streetDistance(next.exact, nearestBuyer(next.exact).pos);
    const t = (dist + leg + finish) / mPerMin + (order.length + 1) * STOP_MIN;
    if (t > budgetMin) break; // hết giờ
    order.push(next);
    dist += leg;
    kgSum += next.kg;
    cur = next.exact;
  }
  if (!order.length) return null;
  const end = nearestBuyer(cur);
  const distanceM = dist + streetDistance(cur, end.pos);
  return {
    order,
    end,
    distanceM,
    durationMin: distanceM / mPerMin + order.length * STOP_MIN,
    gain: order.reduce((a, p) => a + collectorGain(p), 0),
    kg: kgSum,
    skipped: posts.length - order.length,
  };
}

/** Lấy hình dạng tuyến đi thật theo đường phố (OSRM trên OpenStreetMap). Lỗi → null, UI vẽ đường thẳng. */
export async function fetchGeometry(points: LatLng[], vehicle: Vehicle, signal?: AbortSignal): Promise<LatLng[] | null> {
  try {
    const coords = points.map((p) => `${p[1].toFixed(6)},${p[0].toFixed(6)}`).join(";");
    const url = `https://routing.openstreetmap.de/${VEHICLES[vehicle].profile}/route/v1/driving/${coords}?overview=full&geometries=geojson`;
    const r = await fetch(url, { signal });
    if (!r.ok) return null;
    const j = await r.json();
    const line: [number, number][] | undefined = j?.routes?.[0]?.geometry?.coordinates;
    return line ? line.map(([lng, lat]) => [lat, lng] as LatLng) : null;
  } catch {
    return null;
  }
}

// ---------------- Khoanh vùng điểm nóng ----------------
export interface Hotspot {
  id: string;
  center: LatLng;
  radius: number;
  posts: Post[];
  gain: number;
  kg: number;
  heat: number; // 0..1
}

export function hotspots(posts: Post[], radiusM = 380): Hotspot[] {
  const left = [...posts].sort((a, b) => b.value - a.value);
  const used = new Set<string>();
  const out: Hotspot[] = [];
  for (const seed of left) {
    if (used.has(seed.id)) continue;
    const members = left.filter((p) => !used.has(p.id) && haversine(seed.approx, p.approx) < radiusM);
    if (members.length < 3) continue;
    members.forEach((m) => used.add(m.id));
    const c = centroid(members.map((m) => m.approx));
    const rad = Math.max(...members.map((m) => haversine(c, m.approx))) + 90;
    out.push({
      id: `h-${seed.id}`,
      center: c,
      radius: rad,
      posts: members,
      gain: members.reduce((a, p) => a + collectorGain(p), 0),
      kg: members.reduce((a, p) => a + p.kg, 0),
      heat: 0,
    });
  }
  const max = Math.max(1, ...out.map((h) => h.gain));
  out.forEach((h) => (h.heat = h.gain / max));
  return out.sort((a, b) => b.gain - a.gain);
}

// ---------------- Chia đơn cho cả tổ ----------------
export interface TeamPlan {
  memberId: string;
  posts: Post[];
  gain: number;
  kg: number;
  distanceM: number;
}

/**
 * Chia các điểm đang chờ cho các thành viên trong tổ: ưu tiên điểm giá trị cao, giao cho người
 * gần nhất (tính từ điểm cuối họ đang có), phạt người đã chở nặng để chia đều, không vượt sức chở.
 */
export function assignTeam(
  posts: Post[],
  members: { id: string; base: LatLng; vehicle: Vehicle }[],
  maxStops = 8,
): TeamPlan[] {
  const plans = new Map(members.map((m) => [m.id, { memberId: m.id, posts: [] as Post[], gain: 0, kg: 0, distanceM: 0, last: m.base, cap: VEHICLES[m.vehicle].capKg }]));
  const sorted = [...posts].sort((a, b) => collectorGain(b) - collectorGain(a));
  for (const p of sorted) {
    let best: { id: string; cost: number } | null = null;
    for (const pl of plans.values()) {
      if (pl.posts.length >= maxStops || pl.kg + p.kg > pl.cap) continue;
      const d = streetDistance(pl.last, p.exact);
      const cost = d * (1 + pl.kg / pl.cap) * (1 + pl.posts.length * 0.08);
      if (d > 2500) continue;
      if (!best || cost < best.cost) best = { id: pl.memberId, cost };
    }
    if (!best) continue;
    const pl = plans.get(best.id)!;
    pl.distanceM += streetDistance(pl.last, p.exact);
    pl.last = p.exact;
    pl.posts.push(p);
    pl.gain += collectorGain(p);
    pl.kg += p.kg;
  }
  return [...plans.values()].map(({ last, cap, ...rest }) => (void last, void cap, rest));
}
