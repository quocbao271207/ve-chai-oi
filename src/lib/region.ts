import type { LatLng } from "./geo";

/**
 * Cấu hình vùng phục vụ. Đổi sang tỉnh khác: sửa file này + seed.ts.
 * Giai đoạn thí điểm: khu trung tâm TP. Huế; bản đồ khoá trong phạm vi tỉnh.
 */
export const REGION = {
  name: "TP. Huế",
  fullName: "Thành phố Huế",
  center: [16.4637, 107.5909] as LatLng,
  defaultZoom: 14,
  minZoom: 11,
  maxZoom: 18,
  /** Khung giới hạn kéo bản đồ (toàn tỉnh). */
  maxBounds: [
    [15.95, 106.95],
    [16.8, 108.3],
  ] as [LatLng, LatLng],
  /** Vùng thí điểm (ước lượng, phục vụ demo). */
  pilotZone: [
    [16.5065, 107.5440],
    [16.5085, 107.5900],
    [16.4985, 107.6230],
    [16.4800, 107.6420],
    [16.4520, 107.6380],
    [16.4300, 107.6170],
    [16.4205, 107.5800],
    [16.4330, 107.5470],
    [16.4580, 107.5300],
    [16.4850, 107.5330],
  ] as LatLng[],
  /** Các khu dân cư dùng cho bảng xếp hạng & bài đăng. */
  areas: [
    { name: "Vĩnh Ninh", center: [16.4615, 107.5875] as LatLng },
    { name: "Phú Hội", center: [16.4655, 107.5975] as LatLng },
    { name: "Vỹ Dạ", center: [16.4725, 107.6090] as LatLng },
    { name: "An Cựu", center: [16.4520, 107.6010] as LatLng },
    { name: "Đông Ba", center: [16.4745, 107.5885] as LatLng },
    { name: "Tây Lộc", center: [16.4805, 107.5700] as LatLng },
    { name: "Kim Long", center: [16.4630, 107.5555] as LatLng },
    { name: "Phú Hậu", center: [16.4855, 107.5955] as LatLng },
    { name: "Xuân Phú", center: [16.4620, 107.6110] as LatLng },
    { name: "Trường An", center: [16.4480, 107.5840] as LatLng },
    { name: "Thuỷ Xuân", center: [16.4380, 107.5690] as LatLng },
    { name: "Hương Sơ", center: [16.4965, 107.5680] as LatLng },
  ],
  /** Vị trí mặc định của người dùng demo. */
  demoHome: [16.4668, 107.5958] as LatLng,
  demoHomeLabel: "Kiệt 12 Nguyễn Công Trứ, Phú Hội",
};

/** Tile OpenStreetMap (miễn phí, cần ghi nguồn). Màu được làm dịu bằng CSS (.leaflet-tile-pane) để ghim nổi bật. */
export const TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';
