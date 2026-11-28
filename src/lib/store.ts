import { create } from "zustand";
import { persist } from "zustand/middleware";
import {
  BADGES,
  MILESTONES,
  badgeState,
  computePoints,
  currentChallenge,
  levelOf,
  streakWeeks,
  weekKey,
  BONUS,
  type Stats,
} from "./gamification";
import { fuzz, type LatLng } from "./geo";
import { MATERIALS, valuate, type Items, type MaterialId } from "./materials";
import { REGION } from "./region";
import { kg as fmtKg, vnd } from "./format";
import { COLLECTORS, ME_COLLECTOR, seedEarnings, seedHistory, seedPosts } from "./seed";
import type { Bag, Celebration, EarningDay, Post, PostMode, Role, Trip, Tx, Vars, Voucher } from "./types";
import { isCollectable } from "./materials";
import type { Detection } from "./detect";
import { collectorGain } from "./routing";
import type { HazardId } from "./hazards";

export interface ScanDraft {
  photo: string; // data URL (đã thu nhỏ)
  thumb: string;
  items: Items;
  detections: Detection[];
  source: "ai" | "device" | "sample" | "manual";
  note?: string;
  noteVars?: Vars;
  /** Ảnh gần giống ảnh đã dùng trước đây (chống dùng lại ảnh). */
  duplicate?: boolean;
  /** Lá chắn an toàn: mối nguy AI gợi ý hoặc người dùng tự đánh dấu. */
  hazards?: HazardId[];
  /** Mối nguy AI gợi ý ban đầu (để đo AI giúp được bao nhiêu). */
  aiHazards?: HazardId[];
}

interface Toast {
  id: number;
  text: string;
  icon?: string;
  vars?: Vars;
}

/** Ngưỡng gợi ý đăng bài: các tổ thu gom ưu tiên đơn từ 5kg. */
export const BAG_TARGET_KG = 5;

interface State {
  onboarded: boolean;
  role: Role;
  profile: { name: string; area: string; home: LatLng; homeLabel: string; avatar: string };
  txs: Tx[];
  posts: Post[];
  vouchers: Voucher[];
  trip: Trip | null;
  earnings: EarningDay[];
  simulate: boolean;
  celebration: Celebration | null;
  toasts: Toast[];
  draft: ScanDraft | null;
  bag: Bag | null;
  photoHashes: { h: string; ts: number }[];
  voiceOn: boolean;
  minKg: number;
  /** Quỹ Tấm lòng: Hạt đã góp theo từng hạng mục (tách khỏi Hạt tích luỹ — không làm tụt cây). */
  fund: Record<string, number>;
  /** Chữ to cho người lớn tuổi. */
  bigText: boolean;

  setRole: (r: Role) => void;
  finishOnboarding: (role: Role, name?: string) => void;
  setDraft: (d: ScanDraft | null) => void;
  updateDraftItems: (items: Items) => void;
  toggleDraftHazard: (h: HazardId) => void;
  createPost: (p: { mode: PostMode; window: string; note?: string; exact: LatLng; address: string }) => Post | null;
  cancelPost: (id: string) => void;
  claimPost: (id: string, collectorId?: string) => void;
  completePost: (id: string) => void;
  recordDropoff: (buyerName: string, items: Items) => void;
  claimMilestone: (id: string) => Voucher | null;
  useVoucher: (id: string) => void;
  startTrip: (t: Trip) => void;
  markStop: (postId: string) => void;
  endTrip: () => void;
  setSimulate: (b: boolean) => void;
  dismissCelebration: () => void;
  toast: (text: string, icon?: string, vars?: Vars) => void;
  resetDemo: () => void;
  addDraftToBag: () => void;
  bagToDraft: () => void;
  clearBag: () => void;
  rememberPhoto: (h: string) => void;
  setVoice: (b: boolean) => void;
  donateToFund: (itemId: string, hat: number) => boolean;
  setBigText: (b: boolean) => void;
  setMinKg: (n: number) => void;
  assignPosts: (a: { postId: string; collectorId: string }[]) => void;
}

// ---------------- Thống kê suy ra từ lịch sử ----------------
export function statsFrom(txs: Tx[], now = Date.now()): Stats {
  const s: Stats = {
    points: 0,
    completed: 0,
    posts: 0,
    dropoffs: 0,
    donations: 0,
    kg: 0,
    co2: 0,
    value: 0,
    toCollectors: 0,
    byMaterial: {},
    maxKindsInOneScan: 0,
    streak: 0,
  };
  const weeks: string[] = [];
  for (const t of txs) {
    s.points += t.points;
    if (t.type === "post") s.posts++;
    if (t.type === "pickup" || t.type === "dropoff") {
      s.completed++;
      weeks.push(weekKey(t.ts));
      if (t.type === "dropoff") s.dropoffs++;
      if (t.mode === "donate") s.donations++;
      s.kg += t.kg ?? 0;
      s.co2 += t.co2 ?? 0;
      s.value += t.value ?? 0;
      if (t.type === "pickup") s.toCollectors += t.mode === "donate" ? t.value ?? 0 : (t.value ?? 0) * 0.25;
      const kinds = Object.values(t.items ?? {}).filter(Boolean).length;
      s.maxKindsInOneScan = Math.max(s.maxKindsInOneScan, kinds);
      for (const [id, n] of Object.entries(t.items ?? {}) as [MaterialId, number][])
        s.byMaterial[id] = (s.byMaterial[id] ?? 0) + n;
    }
  }
  s.streak = streakWeeks(weeks, now);
  return s;
}

export function activeWeeks(txs: Tx[]) {
  return txs.filter((t) => t.type === "pickup" || t.type === "dropoff").map((t) => weekKey(t.ts));
}

/** Tiến độ thử thách tuần hiện tại. */
export function challengeProgress(txs: Tx[], now = Date.now()) {
  const ch = currentChallenge(now);
  const wk = weekKey(now);
  let n = 0;
  for (const t of txs)
    if ((t.type === "pickup" || t.type === "dropoff") && weekKey(t.ts) === wk) n += t.items?.[ch.material] ?? 0;
  return { challenge: ch, count: n, pct: Math.min(1, n / ch.target) };
}

const uid = (p: string) => `${p}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
const code = () =>
  "VCO-" +
  Array.from({ length: 6 }, () => "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"[Math.floor(Math.random() * 32)]).join("");

function initialData() {
  const now = Date.now();
  const history = seedHistory(now);
  // Gán điểm cho lịch sử theo đúng luật hiện hành
  const sorted = [...history].sort((a, b) => a.ts - b.ts);
  const seenWeeks = new Set<string>();
  for (const t of sorted) {
    const wk = weekKey(t.ts);
    const pb = computePoints(t.items!, { mode: t.mode!, weekFirst: !seenWeeks.has(wk) });
    seenWeeks.add(wk);
    t.points = pb.total;
  }
  const earned = sorted.reduce((a, t) => a + t.points, 0);
  const welcome: Tx = {
    id: "t-welcome",
    type: "bonus",
    ts: now - 5 * 7 * 86400000,
    title: "Quà chào mừng thành viên mới",
    points: Math.max(80, 520 - earned),
  };
  const txs = [welcome, ...sorted];
  const vouchers: Voucher[] = [
    { id: "v-1", milestoneId: "m100", code: "VCO-7K2QPA", claimedAt: now - 20 * 86400000, expiresAt: now + 10 * 86400000, usedAt: now - 18 * 86400000 },
    { id: "v-2", milestoneId: "m300", code: "VCO-H4TB9X", claimedAt: now - 6 * 86400000, expiresAt: now + 54 * 86400000 },
  ];
  // Một bài đăng đang chờ của chính người dùng
  const myItems: Items = { pet: 14, can: 9, carton: 2 };
  const v = valuate(myItems);
  const myPost: Post = {
    id: "p-mine-1",
    mine: true,
    ownerName: "Bạn",
    ownerKind: "home",
    area: "Phú Hội",
    createdAt: now - 40 * 60000,
    items: myItems,
    value: v.value,
    kg: v.kg,
    mode: "donate",
    window: "Chiều nay 14:00 – 17:00",
    note: "Túi để trước cổng sắt màu xanh",
    exact: REGION.demoHome,
    approx: fuzz(REGION.demoHome, "p-mine-1"),
    address: REGION.demoHomeLabel,
    status: "claimed",
    claimedBy: "c-lan",
    claimedAt: now - 12 * 60000,
    etaMin: 25,
  };
  return { txs, vouchers, posts: [myPost, ...seedPosts(now)], earnings: seedEarnings(now) };
}

const today = () => new Date().toISOString().slice(0, 10);

export const useApp = create<State>()(
  persist(
    (set, get) => {
      /** Cộng điểm + phát hiện lên cấp, huy hiệu, mốc quà mới. */
      const award = (
        tx: Tx,
        title: string,
        subtitle: string,
        lines: Celebration["lines"],
        titleVars?: Vars,
        subtitleVars?: Vars,
      ) => {
        const before = statsFrom(get().txs);
        const txs = [...get().txs, tx];
        const after = statsFrom(txs);
        const lvB = levelOf(before.points).level;
        const lvA = levelOf(after.points).level;
        const badges = BADGES.filter((b) => !badgeState(b, before).done && badgeState(b, after).done).map((b) => b.id);
        const milestones = MILESTONES.filter((m) => before.points < m.points && after.points >= m.points).map((m) => m.id);
        set({
          txs,
          celebration: {
            title,
            titleVars,
            subtitle,
            subtitleVars,
            points: tx.points,
            lines,
            levelUp: lvA.n > lvB.n ? lvA.name : undefined,
            badges,
            milestones,
          },
        });
      };

      const isWeekFirst = () => {
        const wk = weekKey(Date.now());
        return !get().txs.some((t) => (t.type === "pickup" || t.type === "dropoff") && weekKey(t.ts) === wk);
      };

      const ch = () => {
        const c = currentChallenge();
        return c;
      };

      return {
        onboarded: false,
        role: "user",
        profile: { name: "Minh Anh", area: "Phú Hội", home: REGION.demoHome, homeLabel: REGION.demoHomeLabel, avatar: "🧑🏻" },
        ...initialData(),
        trip: null,
        simulate: true,
        celebration: null,
        toasts: [],
        draft: null,
        bag: null,
        photoHashes: [],
        voiceOn: true,
        minKg: 0,
        fund: {},
        bigText: false,

        setRole: (role) => set({ role }),
        finishOnboarding: (role, name) =>
          set((s) => ({ onboarded: true, role, profile: name ? { ...s.profile, name } : s.profile })),
        setDraft: (draft) => set({ draft }),
        updateDraftItems: (items) => set((s) => (s.draft ? { draft: { ...s.draft, items } } : {})),
        toggleDraftHazard: (h) =>
          set((s) => {
            if (!s.draft) return {};
            const cur = s.draft.hazards ?? [];
            return { draft: { ...s.draft, hazards: cur.includes(h) ? cur.filter((x) => x !== h) : [...cur, h] } };
          }),

        createPost: ({ mode, window, note, exact, address }) => {
          const d = get().draft;
          if (!d) return null;
          const items = Object.fromEntries(Object.entries(d.items).filter(([k, n]) => n && isCollectable(k as MaterialId))) as Items;
          const v = valuate(items);
          const id = uid("p");
          const post: Post = {
            id,
            mine: true,
            ownerName: get().profile.name,
            ownerKind: "home",
            area: get().profile.area,
            createdAt: Date.now(),
            items,
            value: v.value,
            kg: v.kg,
            photo: d.thumb,
            mode,
            window,
            note,
            exact,
            approx: fuzz(exact, id),
            address,
            status: "open",
            hazards: d.hazards?.length ? d.hazards : undefined,
          };
          const tx: Tx = { id: uid("t"), type: "post", ts: Date.now(), title: "Đăng ve chai lên bản đồ", points: BONUS.post };
          set((s) => ({ posts: [post, ...s.posts], draft: null }));
          award(tx, "Đã đăng lên bản đồ!", "Người thu gom quanh bạn sẽ thấy bài đăng ngay.", [
            { label: "Đăng bài", pts: BONUS.post },
          ]);
          return post;
        },

        cancelPost: (id) => set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, status: "cancelled" } : p)) })),

        claimPost: (id, collectorId = ME_COLLECTOR.id) =>
          set((s) => ({
            posts: s.posts.map((p) =>
              p.id === id
                ? { ...p, status: "claimed", claimedBy: collectorId, claimedAt: Date.now(), etaMin: 10 + Math.floor(Math.random() * 25) }
                : p,
            ),
          })),

        completePost: (id) => {
          const post = get().posts.find((p) => p.id === id);
          if (!post || post.status === "done") return;
          set((s) => ({ posts: s.posts.map((p) => (p.id === id ? { ...p, status: "done", doneAt: Date.now() } : p)) }));
          if (post.mine) {
            const c = COLLECTORS.find((c) => c.id === post.claimedBy) ?? ME_COLLECTOR;
            const v = valuate(post.items);
            const pb = computePoints(post.items, { mode: post.mode, challenge: ch(), weekFirst: isWeekFirst() });
            const tx: Tx = {
              id: uid("t"),
              type: "pickup",
              ts: Date.now(),
              title: post.mode === "donate" ? "Tặng {who}" : "Bán cho {who}",
              vars: { who: c.name },
              points: pb.total,
              items: post.items,
              value: v.value,
              kg: v.kg,
              co2: v.co2,
              mode: post.mode,
              who: c.name,
            };
            award(
              tx,
              post.mode === "donate" ? "{name} cảm ơn bạn!" : "Giao dịch hoàn tất!",
              post.mode === "donate" ? "Bạn vừa giúp {name} có thêm khoảng {value} hôm nay." : "{name} đã nhận {kg} ve chai của bạn.",
              pb.lines,
              { name: c.name },
              { name: c.name, value: vnd(v.value), kg: fmtKg(v.kg) },
            );
          }
        },

        recordDropoff: (buyerName, items) => {
          const v = valuate(items);
          const pb = computePoints(items, { mode: "dropoff", challenge: ch(), weekFirst: isWeekFirst() });
          const tx: Tx = {
            id: uid("t"),
            type: "dropoff",
            ts: Date.now(),
            title: "Mang tới {who}",
            vars: { who: buyerName },
            points: pb.total,
            items,
            value: v.value,
            kg: v.kg,
            co2: v.co2,
            mode: "dropoff",
            who: buyerName,
          };
          set({ draft: null });
          award(tx, "Check-in thành công!", "{name} đã nhận {kg} ve chai của bạn.", pb.lines, undefined, { name: buyerName, kg: fmtKg(v.kg) });
        },

        claimMilestone: (id) => {
          const m = MILESTONES.find((m) => m.id === id);
          const pts = statsFrom(get().txs).points;
          if (!m || pts < m.points || get().vouchers.some((v) => v.milestoneId === id)) return null;
          const v: Voucher = { id: uid("v"), milestoneId: id, code: code(), claimedAt: Date.now(), expiresAt: Date.now() + m.validDays * 86400000 };
          set((s) => ({ vouchers: [v, ...s.vouchers] }));
          return v;
        },
        useVoucher: (id) => set((s) => ({ vouchers: s.vouchers.map((v) => (v.id === id ? { ...v, usedAt: Date.now() } : v)) })),

        startTrip: (t) => {
          for (const st of t.stops) {
            const p = get().posts.find((p) => p.id === st.postId);
            if (p && p.status === "open") get().claimPost(p.id);
          }
          set({ trip: t });
        },
        markStop: (postId) => {
          const t = get().trip;
          if (!t) return;
          const post = get().posts.find((p) => p.id === postId);
          set({ trip: { ...t, stops: t.stops.map((s) => (s.postId === postId ? { ...s, done: true } : s)) } });
          if (post) {
            get().completePost(postId);
            // Phía người thu gom: cộng thu nhập hôm nay
            set((s) => {
              const d = today();
              const earnings = [...s.earnings];
              const i = earnings.findIndex((e) => e.date === d);
              const row = i >= 0 ? { ...earnings[i] } : { date: d, value: 0, kg: 0, stops: 0, km: 0 };
              row.value += collectorGain(post);
              row.kg += post.kg;
              row.stops += 1;
              if (i >= 0) earnings[i] = row;
              else earnings.push(row);
              return { earnings };
            });
          }
        },
        endTrip: () =>
          set((s) => {
            if (!s.trip) return {};
            const d = today();
            const earnings = s.earnings.map((e) => (e.date === d ? { ...e, km: e.km + s.trip!.distanceM / 1000 } : e));
            // Trả lại các điểm chưa lấy
            const undone = new Set(s.trip.stops.filter((x) => !x.done).map((x) => x.postId));
            const posts = s.posts.map((p) =>
              undone.has(p.id) && p.claimedBy === ME_COLLECTOR.id && !p.mine ? { ...p, status: "open" as const, claimedBy: undefined } : p,
            );
            return { trip: null, earnings, posts };
          }),

        setSimulate: (simulate) => set({ simulate }),
        dismissCelebration: () => set({ celebration: null }),
        toast: (text, icon, vars) => {
          const id = Date.now() + Math.random();
          set((s) => ({ toasts: [...s.toasts, { id, text, icon, vars }] }));
          setTimeout(() => set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })), 2800);
        },
        addDraftToBag: () => {
          const d = get().draft;
          if (!d) return;
          const b = get().bag ?? { items: {}, adds: 0, thumbs: [], updatedAt: 0 };
          const items: Items = { ...b.items };
          for (const [k, n] of Object.entries(d.items) as [MaterialId, number][]) if (n) items[k] = (items[k] ?? 0) + n;
          const hazards = [...new Set([...(b.hazards ?? []), ...(d.hazards ?? [])])];
          set({ bag: { items, adds: b.adds + 1, thumbs: [d.thumb, ...b.thumbs].slice(0, 4), updatedAt: Date.now(), hazards }, draft: null });
        },
        bagToDraft: () => {
          const b = get().bag;
          if (!b) return;
          set({
            draft: { photo: b.thumbs[0] ?? "", thumb: b.thumbs[0] ?? "", items: b.items, detections: [], source: "manual", note: "Túi tích luỹ gồm {n} lần chụp.", noteVars: { n: b.adds }, hazards: b.hazards },
            bag: null,
          });
        },
        clearBag: () => set({ bag: null }),
        rememberPhoto: (h) =>
          set((s) => ({ photoHashes: [{ h, ts: Date.now() }, ...s.photoHashes.filter((x) => Date.now() - x.ts < 30 * 86400000)].slice(0, 200) })),
        setVoice: (voiceOn) => set({ voiceOn }),
        setBigText: (bigText) => set({ bigText }),
        donateToFund: (itemId, hat) => {
          const s = get();
          const given = Object.values(s.fund).reduce((a, b) => a + b, 0);
          const available = statsFrom(s.txs).points - given;
          if (hat <= 0 || hat > available) return false;
          set({ fund: { ...s.fund, [itemId]: (s.fund[itemId] ?? 0) + hat } });
          return true;
        },
        setMinKg: (minKg) => set({ minKg }),
        assignPosts: (a) =>
          set((s) => {
            const m = new Map(a.map((x) => [x.postId, x.collectorId]));
            return {
              posts: s.posts.map((p) =>
                m.has(p.id) && p.status === "open"
                  ? { ...p, status: "claimed" as const, claimedBy: m.get(p.id), claimedAt: Date.now(), etaMin: 15 + Math.floor(Math.random() * 30) }
                  : p,
              ),
            };
          }),
        resetDemo: () =>
          set((s) => ({
            ...initialData(),
            trip: null,
            draft: null,
            bag: null,
            photoHashes: [],
            celebration: null,
            fund: {},
            onboarded: s.onboarded,
            role: s.role,
          })),
      };
    },
    {
      // v4: bài đăng có thêm trường hazards (Lá chắn an toàn) — đổi tên để nạp lại dữ liệu demo mới.
      name: "vechai-oi-v4",
      partialize: (s) => {
        const { celebration, toasts, ...rest } = s;
        void celebration;
        void toasts;
        return rest;
      },
    },
  ),
);

export const useStats = () => {
  const txs = useApp((s) => s.txs);
  return statsFrom(txs);
};

export { MATERIALS };
