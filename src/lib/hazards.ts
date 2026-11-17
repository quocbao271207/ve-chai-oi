// Lá chắn an toàn: những mối nguy trong đống ve chai mà người thu gom cần biết TRƯỚC khi tới lấy.
// Người thu gom (phần lớn là phụ nữ trung niên) hay bị thương do vật sắc, kim tiêm, bình gas, pin phồng.
// AI gợi ý từ ảnh; người đăng xác nhận hoặc tự đánh dấu — app không bao giờ tự chặn bài đăng.

export type HazardId = "broken_glass" | "sharp" | "needle" | "gas" | "swollen_battery" | "chemical";

export interface Hazard {
  id: HazardId;
  icon: string;
  name: string;
  /** Lời nhắc cho người thu gom (đọc to được). */
  collector: string;
  /** Cách người dân chuẩn bị cho an toàn trước khi giao. */
  prep: string;
  /** Mối nguy nặng: kim tiêm, gas, pin phồng, hoá chất. */
  severe?: boolean;
}

export const HAZARDS: Record<HazardId, Hazard> = {
  broken_glass: {
    id: "broken_glass",
    icon: "🥃",
    name: "Thuỷ tinh vỡ",
    collector: "Có thuỷ tinh vỡ — mang găng tay dày, không bốc bằng tay trần.",
    prep: "Gói mảnh vỡ bằng giấy báo, dán băng keo và ghi chữ “KÍNH VỠ”.",
  },
  sharp: {
    id: "sharp",
    icon: "🔪",
    name: "Kim loại sắc cạnh",
    collector: "Có kim loại sắc cạnh — đeo găng, không nhét vào bao mỏng.",
    prep: "Bẻ cong mép sắc vào trong hoặc bọc bằng bìa carton.",
  },
  needle: {
    id: "needle",
    icon: "💉",
    name: "Kim tiêm, vật y tế",
    collector: "Có kim tiêm — không chạm tay, chỉ nhận khi đã được đựng trong chai nhựa cứng có nắp.",
    prep: "Cho kim tiêm vào chai nhựa cứng, đậy nắp, dán băng keo. Không trộn vào ve chai.",
    severe: true,
  },
  gas: {
    id: "gas",
    icon: "🧯",
    name: "Bình gas, bình xịt",
    collector: "Có bình gas hoặc bình xịt — không đâm thủng, không để gần lửa hay nắng gắt.",
    prep: "Xịt hết, không đục lỗ. Để riêng, xa nguồn nhiệt.",
    severe: true,
  },
  swollen_battery: {
    id: "swollen_battery",
    icon: "🔋",
    name: "Pin phồng, sạc dự phòng hỏng",
    collector: "Có pin phồng — có thể bốc cháy. Không ép, không bỏ chung bao.",
    prep: "Dán băng keo hai cực, để trong hộp kín, mang tới điểm thu hồi pin.",
    severe: true,
  },
  chemical: {
    id: "chemical",
    icon: "☣️",
    name: "Hoá chất, sơn, thuốc trừ sâu",
    collector: "Có can hoá chất — không ngửi, không đổ chung, để xa thức ăn.",
    prep: "Đậy chặt nắp, giữ nguyên nhãn, để riêng khỏi ve chai.",
    severe: true,
  },
};

export const HAZARD_LIST = Object.values(HAZARDS);
export const HAZARD_IDS = Object.keys(HAZARDS) as HazardId[];

export function parseHazards(x: unknown): HazardId[] {
  if (!Array.isArray(x)) return [];
  return [...new Set(x.filter((h): h is HazardId => typeof h === "string" && h in HAZARDS))];
}

export const hasSevere = (hs?: HazardId[]) => !!hs?.some((h) => HAZARDS[h].severe);
