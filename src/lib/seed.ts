import { fuzz, type LatLng } from "./geo";
import { MATERIALS, valuate, type Items, type MaterialId } from "./materials";
import { REGION } from "./region";
import type { Buyer, Collector, EarningDay, Neighbor, Post, Tx } from "./types";

export function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const pick = <T,>(r: () => number, arr: T[]) => arr[Math.floor(r() * arr.length)];

// ---------------- Vựa / điểm thu mua (tên minh hoạ) ----------------
function priceBoard(r: () => number, accepts: MaterialId[]) {
  const p: Partial<Record<MaterialId, number>> = {};
  for (const id of accepts) p[id] = Math.round((MATERIALS[id].pricePerKg * (0.9 + r() * 0.22)) / 100) * 100;
  return p;
}

const ALL: MaterialId[] = ["pet", "can", "glass", "carton", "paper", "hdpe", "metal", "ewaste", "tetra", "battery"];

export function seedBuyers(): Buyer[] {
  const r = rng(7);
  const raw: Omit<Buyer, "prices">[] = [
    { id: "b1", name: "Điểm Xanh Phú Hội", owner: "Chị Hoa", address: "Kiệt 45 Bà Triệu", pos: [16.4598, 107.6052], hours: "6:00 – 18:30", open: [6, 18.5], partner: true, rating: 4.8, reviews: 126, accepts: ALL, note: "Có cân điện tử, nhận cả pin cũ để xử lý riêng." },
    { id: "b2", name: "Vựa ve chai Tư Sáng", owner: "Chú Sáng", address: "Kiệt 88 Hùng Vương", pos: [16.4572, 107.5990], hours: "7:00 – 17:30", open: [7, 17.5], partner: true, rating: 4.6, reviews: 88, accepts: ["pet", "can", "carton", "paper", "metal", "hdpe"] },
    { id: "b3", name: "Thu mua Đông Ba", owner: "Cô Liên", address: "Gần cổng sau chợ Đông Ba", pos: [16.4766, 107.5912], hours: "5:30 – 16:00", open: [5.5, 16], partner: true, rating: 4.7, reviews: 203, accepts: ["pet", "can", "glass", "carton", "paper"] },
    { id: "b4", name: "Vựa Thành Lợi", owner: "Anh Lợi", address: "Đường Kim Long", pos: [16.4612, 107.5528], hours: "7:00 – 18:00", open: [7, 18], partner: false, rating: 4.3, reviews: 41, accepts: ["metal", "ewaste", "can", "carton"] },
    { id: "b5", name: "Vựa Út Mến", owner: "Cô Mến", address: "Kiệt 120 An Dương Vương", pos: [16.4488, 107.6038], hours: "6:30 – 18:00", open: [6.5, 18], partner: true, rating: 4.9, reviews: 157, accepts: ALL },
    { id: "b6", name: "Điểm Xanh Vỹ Dạ", owner: "Anh Phúc", address: "Đường Nguyễn Sinh Cung", pos: [16.4752, 107.6118], hours: "7:00 – 19:00", open: [7, 19], partner: true, rating: 4.7, reviews: 74, accepts: ["pet", "can", "glass", "hdpe", "paper", "carton"] },
    { id: "b7", name: "Vựa Phú Hậu", owner: "Chú Bình", address: "Đường Chi Lăng", pos: [16.4878, 107.5938], hours: "6:00 – 17:00", open: [6, 17], partner: false, rating: 4.4, reviews: 52, accepts: ["metal", "carton", "paper", "can", "pet"] },
    { id: "b9", name: "Trạm Xanh tự động 24/7", owner: "Máy thu hồi chai lon", address: "Sảnh TTTM, đường Hùng Vương", pos: [16.4631, 107.5968], hours: "Mở cả ngày", open: [0, 24], partner: true, rating: 4.6, reviews: 312, accepts: ["pet", "can", "glass"], note: "Máy tự cân & đếm chai, lon — quét mã QR trên máy để nhận Hạt xanh." },
    { id: "b8", name: "Thu mua Thuỷ Xuân", owner: "Cô Hạnh", address: "Đường Minh Mạng", pos: [16.4368, 107.5716], hours: "7:00 – 17:00", open: [7, 17], partner: false, rating: 4.2, reviews: 29, accepts: ["glass", "metal", "pet", "can"] },
  ];
  return raw.map((b) => ({ ...b, prices: priceBoard(r, b.accepts) }));
}

// ---------------- Người thu gom ----------------
export const COLLECTORS: Collector[] = [
  { id: "c-lan", name: "Cô Lan", vehicle: "bike", area: "Phú Hội", rating: 4.9, trips: 312, years: 11, avatar: "👩🏻‍🦳", color: "#0E6B47", base: [16.4642, 107.5925] },
  { id: "c-tu", name: "Chú Tư", vehicle: "cart", area: "An Cựu", rating: 4.8, trips: 540, years: 18, avatar: "👨🏽‍🦳", color: "#B07A3B", base: [16.4505, 107.602] },
  { id: "c-mai", name: "Cô Mai", vehicle: "walk", area: "Đông Ba", rating: 4.9, trips: 198, years: 7, avatar: "👩🏽", color: "#C2412D", base: [16.475, 107.588] },
  { id: "c-hang", name: "Chị Hằng", vehicle: "bike", area: "Vỹ Dạ", rating: 4.7, trips: 120, years: 3, avatar: "👩🏻", color: "#1E63B5", base: [16.473, 107.61] },
  { id: "c-bay", name: "Cô Bảy", vehicle: "walk", area: "Vĩnh Ninh", rating: 4.8, trips: 260, years: 14, avatar: "👵🏻", color: "#7B5CD6", base: [16.461, 107.586] },
  { id: "c-thao", name: "Chị Thảo", vehicle: "bike", area: "Phú Hậu", rating: 4.6, trips: 88, years: 2, avatar: "👩🏼", color: "#D08A12", base: [16.486, 107.595] },
];

/** Tổ hợp tác do Cô Lan làm tổ trưởng (mô phỏng mô hình tổ ve chai công nghệ ở Huế). */
export const TEAM = { name: "Tổ ve chai Phú Hội", leaderId: "c-lan", memberIds: ["c-lan", "c-tu", "c-mai", "c-hang", "c-bay", "c-thao"] };

export const ME_COLLECTOR = COLLECTORS[0];

// ---------------- Bài đăng của cộng đồng ----------------
const HOMES = ["Nhà chị Thu", "Anh Khoa", "Gia đình cô Ngọc", "Bạn Vy", "Nhà bác Hùng", "Chị Phương", "Anh Tâm", "Nhà cô Hiền", "Bạn Quân", "Chị Mỹ", "Anh Đức", "Nhà bà Năm", "Bạn Linh", "Chị Trâm"];
const SHOPS = ["Quán cơm hến O Mai", "Tạp hoá Bảy Hiền", "Quán chè Hẻm", "Cà phê Sân Thượng", "Quán nhậu Bờ Sông", "Tiệm bánh Bèo Nậm Lọc", "Văn phòng Trẻ Xanh"];
const WINDOWS = ["Sáng nay 7:00 – 10:00", "Trưa nay 11:00 – 13:00", "Chiều nay 14:00 – 17:00", "Tối nay 18:00 – 20:00", "Cả ngày hôm nay", "Sáng mai 7:00 – 11:00"];
const STREETS = ["Kiệt", "Hẻm", "Đường"];
const NOTES = ["Để trước cổng, có ghi chữ 'Ve chai'", "Gọi cổng giúp mình nha cô", "Túi xanh dương cạnh cột điện", "Có cả chậu nhôm cũ", "Thùng carton đã gấp gọn", undefined, undefined, undefined];

function randomItems(r: () => number, shop: boolean): Items {
  const items: Items = {};
  const kinds = 1 + Math.floor(r() * (shop ? 3 : 4));
  const pool: MaterialId[] = shop ? ["can", "can", "pet", "glass", "carton", "carton"] : ["pet", "pet", "can", "carton", "paper", "hdpe", "glass", "metal", "ewaste"];
  for (let i = 0; i < kinds; i++) {
    const id = pick(r, pool);
    const base: Record<MaterialId, number> = { pet: 18, can: 22, glass: 8, carton: 5, paper: 3, hdpe: 6, metal: 3, ewaste: 1, tetra: 6, battery: 4 };
    const baseN = base[id];
    items[id] = (items[id] ?? 0) + Math.max(1, Math.round(baseN * (0.4 + r() * (shop ? 2.4 : 1.3))));
  }
  return items;
}

export function seedPosts(now: number): Post[] {
  const r = rng(42);
  const posts: Post[] = [];
  // mật độ cao hơn ở các khu chợ / trung tâm
  const weights: Record<string, number> = { "Đông Ba": 6, "Phú Hội": 6, "Vĩnh Ninh": 5, "Vỹ Dạ": 4, "An Cựu": 5, "Xuân Phú": 3, "Phú Hậu": 3, "Tây Lộc": 3, "Kim Long": 2, "Trường An": 3, "Thuỷ Xuân": 1, "Hương Sơ": 1 };
  let idx = 0;
  for (const a of REGION.areas) {
    const n = weights[a.name] ?? 2;
    for (let i = 0; i < n; i++) {
      const shop = r() < 0.3;
      const items = randomItems(r, shop);
      const v = valuate(items);
      const spread = 0.0075;
      const exact: LatLng = [a.center[0] + (r() - 0.5) * spread, a.center[1] + (r() - 0.5) * spread];
      const id = `p${++idx}`;
      posts.push({
        id,
        mine: false,
        ownerName: shop ? pick(r, SHOPS) : pick(r, HOMES),
        ownerKind: shop ? "shop" : "home",
        area: a.name,
        createdAt: now - Math.floor(r() * 7 * 3600 * 1000) - 5 * 60000,
        items,
        value: v.value,
        kg: v.kg,
        mode: r() < 0.55 ? "donate" : "sell",
        window: pick(r, WINDOWS),
        note: pick(r, NOTES),
        exact,
        approx: fuzz(exact, id),
        address: `${pick(r, STREETS)} ${10 + Math.floor(r() * 180)}, ${a.name}`,
        status: "open",
      });
    }
  }
  // Lá chắn an toàn (minh hoạ): một phần bài đăng có mối nguy. Dùng rng riêng để không làm đổi dữ liệu ở trên.
  const hr = rng(7);
  for (const p of posts) {
    const x = hr();
    if (p.items.glass && x < 0.4) p.hazards = ["broken_glass"];
    else if (p.items.metal && x < 0.45) p.hazards = ["sharp"];
    else if (p.items.ewaste && x < 0.5) p.hazards = ["swollen_battery"];
    else if (x < 0.05) p.hazards = ["gas"];
    else if (x < 0.07) p.hazards = ["needle"];
  }
  return posts;
}

// ---------------- Lịch sử của người dùng demo ----------------
export function seedHistory(now: number): Tx[] {
  const W = 7 * 86400000;
  const mk = (weeksAgo: number, dayOffset: number, type: Tx["type"], mode: Tx["mode"], items: Items, who?: string): Tx => {
    const v = valuate(items);
    return {
      id: `t-${weeksAgo}-${dayOffset}-${type}`,
      type,
      ts: now - weeksAgo * W - dayOffset * 86400000,
      title: type === "dropoff" ? "Mang tới {who}" : mode === "donate" ? "Tặng {who}" : "Bán cho {who}",
      vars: { who: who ?? "" },
      points: 0,
      items,
      value: v.value,
      kg: v.kg,
      co2: v.co2,
      mode,
      who,
    };
  };
  return [
    mk(3, 1, "pickup", "donate", { can: 20, pet: 15 }, "Cô Lan"),
    mk(2, 2, "dropoff", "dropoff", { carton: 6, paper: 3 }, "Điểm Xanh Phú Hội"),
    mk(1, 3, "pickup", "sell", { pet: 22, glass: 6, can: 12 }, "Chú Tư"),
    mk(1, 0, "pickup", "donate", { can: 18, hdpe: 5, carton: 3, pet: 10 }, "Cô Lan"),
  ];
}

export function seedNeighbors(): Neighbor[] {
  return [
    { name: "Bác Hùng", area: "Phú Hội", points: 2140, avatar: "👴🏻" },
    { name: "Chị Phương", area: "Phú Hội", points: 1385, avatar: "👩🏻" },
    { name: "Quán O Mai", area: "Phú Hội", points: 1210, avatar: "🍲" },
    { name: "Anh Khoa", area: "Phú Hội", points: 880, avatar: "🧑🏻" },
    { name: "Bạn Vy", area: "Phú Hội", points: 610, avatar: "👧🏻" },
    { name: "Nhà cô Hiền", area: "Phú Hội", points: 455, avatar: "👩🏻‍🦱" },
    { name: "Anh Tâm", area: "Phú Hội", points: 320, avatar: "🧔🏻" },
    { name: "Bạn Quân", area: "Phú Hội", points: 190, avatar: "🧑🏻‍🎓" },
  ];
}

export const AREA_BOARD: { area: string; kg: number; members: number }[] = [
  { area: "Đông Ba", kg: 1840, members: 212 },
  { area: "Phú Hội", kg: 1625, members: 188 },
  { area: "Vĩnh Ninh", kg: 1410, members: 160 },
  { area: "An Cựu", kg: 1288, members: 171 },
  { area: "Vỹ Dạ", kg: 1102, members: 133 },
  { area: "Phú Hậu", kg: 860, members: 97 },
  { area: "Tây Lộc", kg: 744, members: 90 },
  { area: "Xuân Phú", kg: 690, members: 84 },
];

export function seedEarnings(now: number): EarningDay[] {
  const r = rng(99);
  const out: EarningDay[] = [];
  for (let i = 13; i >= 1; i--) {
    const d = new Date(now - i * 86400000);
    const stops = 4 + Math.floor(r() * 9);
    const kgv = stops * (1.2 + r() * 1.6);
    out.push({ date: d.toISOString().slice(0, 10), stops, kg: kgv, value: Math.round(kgv * (5200 + r() * 3800)), km: 3 + r() * 6 });
  }
  return out;
}

export const BUYERS: Buyer[] = seedBuyers();

export function isOpen(b: Buyer, d = new Date()) {
  const h = d.getHours() + d.getMinutes() / 60;
  return h >= b.open[0] && h < b.open[1];
}

/** Số tiền ước tính vựa trả cho một tập phế liệu + các loại vựa không nhận. */
export function payoutAt(b: Buyer, items: Items) {
  let value = 0;
  const rejected: MaterialId[] = [];
  for (const [id, n] of Object.entries(items) as [MaterialId, number][]) {
    if (!n) continue;
    if (!b.accepts.includes(id)) {
      rejected.push(id);
      continue;
    }
    value += (b.prices[id] ?? MATERIALS[id].pricePerKg) * MATERIALS[id].avgKg * n;
  }
  return { value: Math.round(value), rejected };
}

/** Giải đấu trường học (tên minh hoạ). */
export const SCHOOLS: { name: string; kg: number; students: number; emoji: string }[] = [
  { name: "THCS Bến Ngự", kg: 642, students: 410, emoji: "🏫" },
  { name: "Tiểu học Vĩnh Ninh", kg: 588, students: 520, emoji: "🎒" },
  { name: "THPT Bờ Sông", kg: 531, students: 860, emoji: "📚" },
  { name: "THCS Phú Hội", kg: 497, students: 380, emoji: "🏫" },
  { name: "Tiểu học An Cựu", kg: 455, students: 470, emoji: "🎒" },
  { name: "THCS Kim Long", kg: 310, students: 300, emoji: "🏫" },
];

/** Tỷ lệ tái chế bắt buộc theo NĐ 05/2025 (một số nhóm bao bì) — cần đối chiếu văn bản hiện hành. */
export const EPR_TARGETS: { material: MaterialId; label: string; rate: number }[] = [
  { material: "carton", label: "Bao bì giấy carton", rate: 0.2 },
  { material: "can", label: "Bao bì nhôm", rate: 0.22 },
  { material: "pet", label: "Bao bì PET cứng", rate: 0.22 },
  { material: "hdpe", label: "Bao bì HDPE/PP cứng", rate: 0.15 },
];
