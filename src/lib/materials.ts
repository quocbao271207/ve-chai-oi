// Danh mục phế liệu. Giá là GIÁ THAM KHẢO dùng cho demo — bản thật lấy từ bảng giá vựa theo khu vực.
export type MaterialId =
  | "pet"
  | "can"
  | "glass"
  | "carton"
  | "paper"
  | "hdpe"
  | "metal"
  | "ewaste"
  | "tetra"
  | "battery";

export interface Material {
  id: MaterialId;
  name: string;
  short: string;
  unit: string; // đơn vị đếm thân thiện
  avgKg: number; // khối lượng trung bình 1 đơn vị
  pricePerKg: number; // VNĐ/kg, giá vựa tham khảo
  co2PerKg: number; // kg CO2e tránh được / kg tái chế (ước tính)
  pointsPerUnit: number; // Hạt xanh / đơn vị
  color: string; // màu nhận diện
  tint: string; // nền nhạt
  hint: string; // mẹo phân loại
  /** Vựa ve chai thường không mua — chỉ điểm thu hồi đối tác nhận (giá 0, vẫn có Hạt). */
  takeback?: boolean;
  /** Rác nguy hại — không giao cho người thu gom, chỉ mang tới điểm thu hồi. */
  hazard?: boolean;
}

export const MATERIALS: Record<MaterialId, Material> = {
  pet: {
    id: "pet",
    name: "Chai nhựa PET",
    short: "Chai nhựa",
    unit: "chai",
    avgKg: 0.022,
    pricePerKg: 6000,
    co2PerKg: 1.5,
    pointsPerUnit: 2,
    color: "#2F8FD8",
    tint: "#E3F1FC",
    hint: "Bóp dẹp, tháo nắp để riêng — vựa trả giá cao hơn.",
  },
  can: {
    id: "can",
    name: "Lon nhôm",
    short: "Lon nhôm",
    unit: "lon",
    avgKg: 0.014,
    pricePerKg: 30000,
    co2PerKg: 9,
    pointsPerUnit: 3,
    color: "#C2412D",
    tint: "#FCE9E5",
    hint: "Lon nhôm là phế liệu giá trị nhất trong nhà — đừng bỏ thùng rác!",
  },
  glass: {
    id: "glass",
    name: "Chai thuỷ tinh",
    short: "Thuỷ tinh",
    unit: "chai",
    avgKg: 0.35,
    pricePerKg: 1500,
    co2PerKg: 0.3,
    pointsPerUnit: 3,
    color: "#2E9E6B",
    tint: "#E2F5EC",
    hint: "Để nguyên chai, không đập vỡ để người thu gom an toàn.",
  },
  carton: {
    id: "carton",
    name: "Thùng carton",
    short: "Carton",
    unit: "thùng",
    avgKg: 0.3,
    pricePerKg: 3500,
    co2PerKg: 0.9,
    pointsPerUnit: 4,
    color: "#B07A3B",
    tint: "#F6ECDF",
    hint: "Gỡ băng keo, gấp dẹp và giữ khô ráo.",
  },
  paper: {
    id: "paper",
    name: "Giấy báo, giấy vụn",
    short: "Giấy",
    unit: "xấp",
    avgKg: 1,
    pricePerKg: 4000,
    co2PerKg: 0.9,
    pointsPerUnit: 8,
    color: "#7A6F5A",
    tint: "#F1EEE7",
    hint: "Buộc thành xấp ~1kg, tránh để ướt.",
  },
  hdpe: {
    id: "hdpe",
    name: "Nhựa cứng (can, chai sữa)",
    short: "Nhựa cứng",
    unit: "cái",
    avgKg: 0.06,
    pricePerKg: 7000,
    co2PerKg: 1.5,
    pointsPerUnit: 2,
    color: "#7B5CD6",
    tint: "#EEE9FB",
    hint: "Tráng sơ nước cho sạch dầu mỡ, sữa.",
  },
  metal: {
    id: "metal",
    name: "Sắt, kim loại vụn",
    short: "Kim loại",
    unit: "món",
    avgKg: 0.5,
    pricePerKg: 8000,
    co2PerKg: 1.5,
    pointsPerUnit: 5,
    color: "#5B6B7A",
    tint: "#E9EDF1",
    hint: "Gom chung vào túi chắc, tránh vật sắc nhọn lộ ra ngoài.",
  },
  ewaste: {
    id: "ewaste",
    name: "Đồ điện tử nhỏ",
    short: "Điện tử",
    unit: "món",
    avgKg: 0.4,
    pricePerKg: 20000,
    co2PerKg: 2,
    pointsPerUnit: 10,
    color: "#D08A12",
    tint: "#FBF0D9",
    hint: "Pin rời phải để riêng — không bỏ chung với rác.",
  },
  tetra: {
    id: "tetra",
    name: "Hộp giấy sữa (Tetra Pak)",
    short: "Hộp sữa giấy",
    unit: "hộp",
    avgKg: 0.03,
    pricePerKg: 0,
    co2PerKg: 1,
    pointsPerUnit: 2,
    color: "#1F8FB0",
    tint: "#DFF2F7",
    hint: "Uống hết, bóp dẹp, gấp góc. Vựa thường không mua nhưng điểm đối tác thu hồi miễn phí.",
    takeback: true,
  },
  battery: {
    id: "battery",
    name: "Pin cũ (rác nguy hại)",
    short: "Pin cũ",
    unit: "viên",
    avgKg: 0.023,
    pricePerKg: 0,
    co2PerKg: 0.5,
    pointsPerUnit: 5,
    color: "#8B3FA8",
    tint: "#F4E7F8",
    hint: "Không bỏ chung rác, không giao cho ve chai. Gom vào chai nhựa kín rồi mang tới điểm thu hồi pin.",
    takeback: true,
    hazard: true,
  },
};

/** Các loại người thu gom nhận (không gồm rác nguy hại). */
export const isCollectable = (id: MaterialId) => !MATERIALS[id].hazard;

export const MATERIAL_LIST = Object.values(MATERIALS);

export type Items = Partial<Record<MaterialId, number>>;

export function unitPrice(id: MaterialId, priceBoard?: Partial<Record<MaterialId, number>>) {
  const m = MATERIALS[id];
  return (priceBoard?.[id] ?? m.pricePerKg) * m.avgKg;
}

export interface Valuation {
  value: number;
  kg: number;
  co2: number;
  count: number;
  kinds: number;
}

export function valuate(items: Items, priceBoard?: Partial<Record<MaterialId, number>>): Valuation {
  let value = 0,
    kg = 0,
    co2 = 0,
    count = 0,
    kinds = 0;
  for (const [id, n] of Object.entries(items) as [MaterialId, number][]) {
    if (!n) continue;
    const m = MATERIALS[id];
    const w = m.avgKg * n;
    kg += w;
    value += (priceBoard?.[id] ?? m.pricePerKg) * w;
    co2 += m.co2PerKg * w;
    count += n;
    kinds += 1;
  }
  return { value: Math.round(value), kg, co2, count, kinds };
}
