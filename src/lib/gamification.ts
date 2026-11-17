import { MATERIALS, type Items, type MaterialId } from "./materials";

// ---------- Cấp độ: cây lớn dần theo Hạt xanh tích luỹ ----------
export interface Level {
  n: number;
  name: string;
  min: number;
  blurb: string;
}

export const LEVELS: Level[] = [
  { n: 1, name: "Hạt mầm", min: 0, blurb: "Mọi khu rừng đều bắt đầu từ một hạt nhỏ." },
  { n: 2, name: "Mầm non", min: 150, blurb: "Bạn đã quen tay phân loại rồi đó!" },
  { n: 3, name: "Chồi xanh", min: 400, blurb: "Hàng xóm bắt đầu để ý thói quen của bạn." },
  { n: 4, name: "Cây non", min: 900, blurb: "Mỗi tuần một túi — đều đặn là sức mạnh." },
  { n: 5, name: "Cây xanh", min: 1800, blurb: "Bạn là điểm sáng của khu phố." },
  { n: 6, name: "Cây cổ thụ", min: 3500, blurb: "Che mát cho cả xóm." },
  { n: 7, name: "Rừng xanh", min: 6000, blurb: "Huyền thoại tái chế của Huế." },
];

export function levelOf(points: number) {
  let cur = LEVELS[0];
  for (const l of LEVELS) if (points >= l.min) cur = l;
  const next = LEVELS.find((l) => l.min > points) ?? null;
  const progress = next ? (points - cur.min) / (next.min - cur.min) : 1;
  return { level: cur, next, progress };
}

// ---------- Mốc quà cố định ----------
export interface Milestone {
  id: string;
  points: number;
  title: string;
  partner: string;
  detail: string;
  kind: "voucher" | "gift";
  emoji: string;
  color: string;
  validDays: number;
}

/** Đối tác là tên minh hoạ cho demo — thay bằng đối tác thật khi triển khai. */
export const MILESTONES: Milestone[] = [
  { id: "m100", points: 100, title: "Cà phê muối 15.000đ", partner: "Cà phê Gác Xép", detail: "Áp dụng mọi chi nhánh tại Huế, 1 ly/lần.", kind: "voucher", emoji: "☕", color: "#8B5A2B", validDays: 30 },
  { id: "m300", points: 300, title: "Túi vải canvas Ve Chai Ơi", partner: "Ve Chai Ơi!", detail: "Nhận tại điểm thu mua đối tác gần nhất.", kind: "gift", emoji: "👜", color: "#0E6B47", validDays: 60 },
  { id: "m600", points: 600, title: "Giảm 30.000đ đi chợ", partner: "Mart Xanh", detail: "Đơn từ 150.000đ, không cộng dồn.", kind: "voucher", emoji: "🛒", color: "#2E9E6B", validDays: 30 },
  { id: "m1000", points: 1000, title: "Chuyến xe 40.000đ", partner: "XeGo", detail: "Giảm cho chuyến xe máy/ô tô nội thành.", kind: "voucher", emoji: "🛵", color: "#1E63B5", validDays: 30 },
  { id: "m1800", points: 1800, title: "Bình giữ nhiệt tre", partner: "Ve Chai Ơi!", detail: "Bình 500ml vỏ tre, khắc tên bạn.", kind: "gift", emoji: "🥤", color: "#B07A3B", validDays: 60 },
  { id: "m2500", points: 2500, title: "Voucher 100.000đ", partner: "Chợ Xanh Online", detail: "Rau sạch, đồ khô, sản phẩm tái chế.", kind: "voucher", emoji: "🥬", color: "#2E9E6B", validDays: 45 },
  { id: "m3500", points: 3500, title: "Cây giống + chậu tái chế", partner: "Vườn Ươm Hương Giang", detail: "Chậu làm từ nhựa tái chế của chính cộng đồng.", kind: "gift", emoji: "🪴", color: "#3F8F3A", validDays: 60 },
  { id: "m5000", points: 5000, title: "Workshop gốm tái chế", partner: "Xưởng Gốm Kim Long", detail: "Buổi trải nghiệm 2 giờ cho 2 người.", kind: "voucher", emoji: "🏺", color: "#C2412D", validDays: 90 },
];

// ---------- Điểm thưởng ----------
export const BONUS = {
  donate: 0.2, // Tặng cô ve chai
  dropoff: 0.3, // Tự mang tới vựa
  weekFirst: 15, // Hoạt động đầu tiên trong tuần
  post: 5, // Đăng bài
};

export function basePoints(items: Items) {
  let p = 0;
  for (const [id, n] of Object.entries(items) as [MaterialId, number][]) p += (n || 0) * MATERIALS[id].pointsPerUnit;
  return p;
}

export interface PointsBreakdown {
  base: number;
  challenge: number;
  mode: number;
  weekFirst: number;
  total: number;
  lines: { label: string; pts: number; vars?: Record<string, string | number> }[];
}

export function computePoints(
  items: Items,
  opts: { mode: "sell" | "donate" | "dropoff"; challenge?: Challenge | null; weekFirst?: boolean },
): PointsBreakdown {
  const base = basePoints(items);
  let challenge = 0;
  if (opts.challenge) {
    const n = items[opts.challenge.material] ?? 0;
    challenge = n * MATERIALS[opts.challenge.material].pointsPerUnit * (opts.challenge.multiplier - 1);
  }
  const rate = opts.mode === "donate" ? BONUS.donate : opts.mode === "dropoff" ? BONUS.dropoff : 0;
  const mode = Math.round((base + challenge) * rate);
  const weekFirst = opts.weekFirst ? BONUS.weekFirst : 0;
  const lines: PointsBreakdown["lines"] = [{ label: "Hạt theo loại phế liệu", pts: base }];
  if (challenge) lines.push({ label: "Thử thách tuần ×{m}", pts: challenge, vars: { m: opts.challenge!.multiplier } });
  if (mode) lines.push({ label: opts.mode === "donate" ? "Tặng cô ve chai +20%" : "Tự mang tới vựa +30%", pts: mode });
  if (weekFirst) lines.push({ label: "Giữ chuỗi tuần xanh", pts: weekFirst });
  return { base, challenge, mode, weekFirst, total: base + challenge + mode + weekFirst, lines };
}

// ---------- Tuần & chuỗi ----------
export function weekKey(ts: number) {
  const d = new Date(ts);
  const day = (d.getDay() + 6) % 7; // T2 = 0
  d.setHours(0, 0, 0, 0);
  d.setDate(d.getDate() - day);
  return d.toISOString().slice(0, 10);
}

export function streakWeeks(activeWeeks: string[], now = Date.now()) {
  const set = new Set(activeWeeks);
  let streak = 0;
  let cursor = new Date(weekKey(now));
  // Tuần hiện tại chưa hoạt động vẫn giữ chuỗi (còn thời gian).
  if (!set.has(cursor.toISOString().slice(0, 10))) cursor.setDate(cursor.getDate() - 7);
  while (set.has(cursor.toISOString().slice(0, 10))) {
    streak++;
    cursor.setDate(cursor.getDate() - 7);
  }
  return streak;
}

export function lastNWeeks(n: number, now = Date.now()) {
  const out: string[] = [];
  const c = new Date(weekKey(now));
  for (let i = 0; i < n; i++) {
    out.unshift(c.toISOString().slice(0, 10));
    c.setDate(c.getDate() - 7);
  }
  return out;
}

// ---------- Thử thách tuần (xoay vòng) ----------
export interface Challenge {
  id: string;
  title: string;
  material: MaterialId;
  target: number;
  multiplier: number;
  blurb: string;
}

const CHALLENGES: Omit<Challenge, "id">[] = [
  { title: "Tuần lễ Lon nhôm", material: "can", target: 30, multiplier: 2, blurb: "Mỗi lon nhôm nhân đôi Hạt xanh." },
  { title: "Carton gấp gọn", material: "carton", target: 10, multiplier: 2, blurb: "Mùa giao hàng — gom thùng carton nào!" },
  { title: "Săn chai PET", material: "pet", target: 40, multiplier: 2, blurb: "Chai nước suối, chai nước ngọt đều tính." },
  { title: "Thuỷ tinh an toàn", material: "glass", target: 12, multiplier: 2, blurb: "Để nguyên chai, không đập vỡ." },
];

export function currentChallenge(now = Date.now()): Challenge {
  const wk = weekKey(now);
  const idx = Math.floor(new Date(wk).getTime() / (7 * 86400000)) % CHALLENGES.length;
  return { id: `ch-${wk}`, ...CHALLENGES[idx] };
}

// ---------- Huy hiệu ----------
export interface Stats {
  points: number;
  completed: number;
  posts: number;
  dropoffs: number;
  donations: number;
  kg: number;
  co2: number;
  value: number;
  toCollectors: number;
  byMaterial: Items;
  maxKindsInOneScan: number;
  streak: number;
}

export interface Badge {
  id: string;
  name: string;
  emoji: string;
  desc: string;
  goal: (s: Stats) => [number, number]; // [hiện tại, mục tiêu]
}

export const BADGES: Badge[] = [
  { id: "first", name: "Bước đầu xanh", emoji: "🌱", desc: "Hoàn tất lần trao ve chai đầu tiên", goal: (s) => [s.completed, 1] },
  { id: "cans", name: "Vua lon", emoji: "🥫", desc: "Tái chế 100 lon nhôm", goal: (s) => [s.byMaterial.can ?? 0, 100] },
  { id: "pet", name: "Thợ săn PET", emoji: "🧴", desc: "Tái chế 150 chai nhựa", goal: (s) => [s.byMaterial.pet ?? 0, 150] },
  { id: "carton", name: "Thợ carton", emoji: "📦", desc: "Tái chế 30 thùng carton", goal: (s) => [s.byMaterial.carton ?? 0, 30] },
  { id: "heart", name: "Tấm lòng vàng", emoji: "💛", desc: "Tặng ve chai cho người thu gom 5 lần", goal: (s) => [s.donations, 5] },
  { id: "self", name: "Tự thân vận động", emoji: "🚲", desc: "Tự mang ve chai tới vựa 3 lần", goal: (s) => [s.dropoffs, 3] },
  { id: "sorter", name: "Phân loại chuẩn", emoji: "🧠", desc: "Một lần chụp có từ 4 loại phế liệu", goal: (s) => [s.maxKindsInOneScan, 4] },
  { id: "streak4", name: "Chuỗi 4 tuần", emoji: "🔥", desc: "Giữ chuỗi tuần xanh 4 tuần liền", goal: (s) => [s.streak, 4] },
  { id: "co2", name: "Giảm 50kg CO₂", emoji: "🌍", desc: "Tổng lượng phát thải tránh được", goal: (s) => [Math.floor(s.co2), 50] },
  { id: "giver", name: "Bạn của cô chú", emoji: "🤝", desc: "Giúp người thu gom có thêm 200.000đ", goal: (s) => [Math.floor(s.toCollectors / 1000), 200] },
];

export function badgeState(b: Badge, s: Stats) {
  const [cur, goal] = b.goal(s);
  return { cur: Math.min(cur, goal), goal, done: cur >= goal, pct: Math.min(1, cur / goal) };
}

/** Quy đổi tác động cho dễ hình dung. */
export function impactEquivalents(co2: number, kgTotal: number) {
  return [
    { emoji: "🌳", label: "{n} cây xanh hấp thụ trong 1 tháng", vars: { n: Math.max(1, Math.round(co2 / 1.8)) } },
    { emoji: "🛵", label: "{n} km xe máy không phát thải", vars: { n: Math.round(co2 / 0.09) } },
    { emoji: "🗑️", label: "{n} túi rác lớn không ra bãi chôn lấp", vars: { n: Math.round(kgTotal / 5) } },
  ];
}
