// Quỹ Tấm lòng: Hạt xanh người dân góp → nhãn hàng tài trợ (EPR) quy đổi thành đồ bảo hộ, sức khoẻ
// cho chính các cô chú ve chai. Hạt góp quỹ tách riêng, KHÔNG làm tụt cây / mốc quà của người góp.
// Số liệu cộng đồng và nhật ký "đã trao" là MINH HOẠ cho bản demo.

export interface FundItem {
  id: string;
  emoji: string;
  name: string;
  why: string; // vì sao cô chú cần
  costHat: number; // số Hạt để đổi 1 suất
  goal: number; // số suất mục tiêu đợt này
  communityHat: number; // Hạt cộng đồng đã góp (minh hoạ)
}

/** Nhà tài trợ quy đổi: 1 Hạt góp quỹ = 100đ hàng hoá (minh hoạ). */
export const VND_PER_HAT = 100;

export const FUND_ITEMS: FundItem[] = [
  { id: "gloves", emoji: "🧤", name: "Găng tay chống cắt", why: "Kính vỡ, nắp lon, tôn rách là chấn thương hay gặp nhất khi bốc ve chai.", costHat: 450, goal: 120, communityHat: 41_850 },
  { id: "raincoat", emoji: "🧥", name: "Áo mưa phản quang", why: "Mùa mưa Huế kéo dài, cô chú kéo xe sớm tối dễ bị tai nạn giao thông.", costHat: 900, goal: 60, communityHat: 30_600 },
  { id: "checkup", emoji: "🩺", name: "Khám sức khoẻ định kỳ", why: "Bệnh da, phổi, đau lưng phổ biến ở người nhặt rác nhưng ít khi được khám.", costHat: 2_500, goal: 40, communityHat: 47_500 },
  { id: "insurance", emoji: "🛡️", name: "Bảo hiểm tai nạn 1 năm", why: "Hầu hết người thu gom làm tự do, không có bảo hiểm khi bị thương.", costHat: 3_200, goal: 25, communityHat: 35_200 },
];

export const FUND_LOG: { date: string; text: string; who: string }[] = [
  { date: "16/11", text: "Trao 40 đôi găng chống cắt", who: "Tổ ve chai công nghệ Phú Hội" },
  { date: "09/11", text: "Trao 25 áo mưa phản quang sau đợt lũ", who: "Tổ ve chai Vỹ Dạ" },
  { date: "28/10", text: "Khám sức khoẻ cho 18 cô chú", who: "Tổ ve chai Đông Ba" },
];

export function itemProgress(it: FundItem, myHat = 0) {
  const total = it.communityHat + myHat;
  const done = Math.floor(total / it.costHat);
  return { total, done: Math.min(done, it.goal), pct: Math.min(1, total / (it.costHat * it.goal)) };
}
