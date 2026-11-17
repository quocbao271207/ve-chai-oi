import type { LatLng } from "./geo";
import type { Items, MaterialId } from "./materials";
import type { HazardId } from "./hazards";

export type Role = "user" | "collector" | "partner";
export type Vars = Record<string, string | number>;
export type PostMode = "sell" | "donate";
export type PostStatus = "open" | "claimed" | "done" | "cancelled";

export interface Post {
  id: string;
  mine: boolean;
  ownerName: string;
  ownerKind: "home" | "shop";
  area: string;
  createdAt: number;
  items: Items;
  value: number;
  kg: number;
  photo?: string; // ảnh thu nhỏ (data URL)
  mode: PostMode;
  window: string;
  note?: string;
  exact: LatLng; // chỉ lộ cho người đã nhận chuyến
  approx: LatLng; // hiển thị công khai (đã làm mờ ~150m)
  address: string;
  status: PostStatus;
  claimedBy?: string;
  claimedAt?: number;
  etaMin?: number;
  doneAt?: number;
  /** Lá chắn an toàn: mối nguy người thu gom cần biết trước khi tới. */
  hazards?: HazardId[];
}

export interface Buyer {
  id: string;
  name: string;
  owner: string;
  address: string;
  pos: LatLng;
  hours: string;
  open: [number, number]; // giờ mở/đóng
  partner: boolean;
  rating: number;
  reviews: number;
  prices: Partial<Record<MaterialId, number>>;
  accepts: MaterialId[];
  note?: string;
}

export interface Collector {
  id: string;
  name: string;
  vehicle: Vehicle;
  area: string;
  rating: number;
  trips: number;
  years: number;
  avatar: string; // emoji
  color: string;
  base: LatLng; // nơi thường xuất phát
}

export type Vehicle = "walk" | "bike" | "cart";

export type TxType = "pickup" | "dropoff" | "post" | "bonus" | "reward";

export interface Tx {
  id: string;
  type: TxType;
  ts: number;
  title: string; // mẫu tiếng Việt, dịch lúc hiển thị
  vars?: Vars;
  points: number;
  items?: Items;
  value?: number;
  kg?: number;
  co2?: number;
  mode?: "sell" | "donate" | "dropoff";
  who?: string;
}

export interface Voucher {
  id: string;
  milestoneId: string;
  code: string;
  claimedAt: number;
  expiresAt: number;
  usedAt?: number;
}

export interface TripStop {
  postId: string;
  done: boolean;
}

export interface Trip {
  id: string;
  startedAt: number;
  vehicle: Vehicle;
  stops: TripStop[];
  endBuyerId: string;
  distanceM: number;
  durationMin: number;
  value: number;
  kg: number;
  geometry?: LatLng[];
}

export interface EarningDay {
  date: string; // yyyy-mm-dd
  value: number;
  kg: number;
  stops: number;
  km: number;
}

export interface Celebration {
  title: string;
  titleVars?: Vars;
  subtitle?: string;
  subtitleVars?: Vars;
  points: number;
  lines: { label: string; pts: number; vars?: Vars }[];
  levelUp?: string;
  badges: string[];
  milestones: string[];
}

export interface Neighbor {
  name: string;
  area: string;
  points: number;
  avatar: string;
}

export interface Bag {
  items: Items;
  adds: number;
  thumbs: string[];
  updatedAt: number;
  hazards?: HazardId[];
}
