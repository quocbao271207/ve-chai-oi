import { AnimatePresence, motion } from "motion/react";
import { matchPath, useLocation, useNavigate } from "react-router-dom";
import { useT } from "../i18n";
import { useApp } from "../lib/store";
import type { Role } from "../lib/types";
import { cx } from "./ui";

/**
 * Panel giới thiệu bên cạnh khung điện thoại (desktop): đổi theo màn hình đang mở.
 * Mỗi màn: VẤN ĐỀ nó giải quyết (1 dòng) → 2–3 điểm chính → gợi ý bấm thử.
 * Người xem demo hiểu ngay "màn này để làm gì" mà không cần người thuyết trình.
 */
interface Intro {
  path: string;
  role: Role | "all";
  icon: string;
  /** Tên ngắn trên chip điều hướng */
  chip: string;
  title: string;
  /** Vấn đề → cách app giải quyết, một câu */
  why: string;
  points: string[];
  tryIt?: string;
  /** Có hiện trên dãy chip không (màn chi tiết thì không) */
  nav?: boolean;
}

const INTROS: Intro[] = [
  {
    path: "/onboarding",
    role: "all",
    icon: "👋",
    chip: "Bắt đầu",
    title: "Một app, ba phía cùng lợi",
    why: "Ve chai trong nhà bị vứt vì không biết bán cho ai, bán bao nhiêu.",
    points: ["Hộ gia đình: chụp ảnh, biết giá, gọi người gom", "Người thu gom: thấy ngay chỗ nào có hàng", "Đối tác: số liệu tái chế đã xác minh"],
    tryIt: "Chọn “Hộ gia đình” để thử chụp ảnh",
  },
  // ---------- Người dùng ----------
  {
    path: "/u",
    role: "user",
    icon: "🏠",
    chip: "Trang chủ",
    nav: true,
    title: "Biến phân loại rác thành thói quen",
    why: "Phân loại một lần thì dễ, giữ được mỗi tuần mới khó.",
    points: ["Cây lớn dần theo Hạt xanh tích được", "Chuỗi tuần + thử thách tuần: lý do quay lại", "Túi tích luỹ: gom đủ 5kg mới đăng"],
    tryIt: "Bấm nút camera ở giữa để định giá",
  },
  {
    path: "/u/scan",
    role: "user",
    icon: "📸",
    chip: "Chụp & định giá",
    nav: true,
    title: "Chụp 1 tấm, biết đống ve chai giá bao nhiêu",
    why: "Người dân không biết đồ mình đáng bao nhiêu nên bị ép giá hoặc vứt đi.",
    points: ["AI đếm từng vật trong đống, gắn giá theo bảng giá vựa", "Mất mạng vẫn chạy: model YOLO ngay trên máy", "Ảnh chụp lại bị phát hiện, chống gian lận điểm"],
    tryIt: "Chọn một ảnh mẫu bên dưới",
  },
  {
    path: "/u/result",
    role: "user",
    icon: "🏷️",
    chip: "Kết quả",
    title: "Giá gắn trên từng vật",
    why: "Thấy rõ tiền nằm ở đâu thì mới muốn phân loại.",
    points: [
      "Khung + giá trên từng vật, sửa số nếu AI đếm sai",
      "Hai lối: đăng cho người gom hoặc tự mang tới vựa",
      "Lá chắn an toàn: đánh dấu kính vỡ, kim tiêm, pin phồng trước khi giao",
    ],
    tryIt: "Thêm vào túi, hoặc đăng lên ngay",
  },
  {
    path: "/u/post",
    role: "user",
    icon: "🚚",
    chip: "Đăng tin",
    title: "Gọi người thu gom tới tận nhà",
    why: "Cô chú ve chai đi lòng vòng, nhà có đồ lại không gặp.",
    points: ["Bản đồ công khai chỉ hiện vòng ~150m", "Địa chỉ thật chỉ mở cho người đã nhận chuyến", "Tặng cô chú: +20% Hạt"],
  },
  {
    path: "/u/buyers",
    role: "user",
    icon: "🛡️",
    chip: "Vựa gần bạn",
    nav: true,
    title: "Tự mang tới vựa trả giá cao nhất",
    why: "Không muốn lộ địa chỉ nhà, nhưng vẫn muốn bán được giá.",
    points: ["So giá các vựa cho đúng đống đồ của bạn", "Biết trước vựa nào không nhận loại gì", "Check-in QR tại vựa: +30% Hạt"],
    tryIt: "Mở một vựa để xem giá chi tiết",
  },
  {
    path: "/u/buyers/:id",
    role: "user",
    icon: "🛡️",
    chip: "Vựa",
    title: "Giá từng loại tại vựa này",
    why: "Đến nơi mới biết vựa không nhận thì mất công.",
    points: ["Bảng giá theo từng loại phế liệu", "Chỉ đường + giờ mở cửa", "Quét QR khi bán để nhận Hạt"],
  },
  {
    path: "/u/posts/:id",
    role: "user",
    icon: "🔄",
    chip: "Bài đăng",
    title: "Theo dõi tới khi bàn giao",
    why: "Đăng xong không biết ai tới, lúc nào tới.",
    points: ["Đang chờ → Đã nhận (giờ dự kiến) → Hoàn tất", "Mã QR bàn giao: xác nhận giao dịch thật"],
  },
  {
    path: "/u/rewards",
    role: "user",
    icon: "🎁",
    chip: "Quà",
    nav: true,
    title: "Quà theo mốc, biết trước phần thưởng",
    why: "Điểm thưởng mơ hồ thì không ai cố gắng.",
    points: ["8 mốc cố định từ 100 đến 5.000 Hạt", "Voucher có mã + QR trong ví", "Hạt chỉ cộng khi được quét QR, chống “chụp ảo”"],
    tryIt: "Nhận một phần quà đã mở khoá",
  },
  {
    path: "/u/leaderboard",
    role: "user",
    icon: "🏆",
    chip: "Xếp hạng",
    nav: true,
    title: "Thi đua giữa hàng xóm, khu phố, trường học",
    why: "Người Việt làm theo hàng xóm nhanh hơn làm theo khẩu hiệu.",
    points: ["Bảng hàng xóm, bảng khu, Giải Trường học xanh", "Quy đổi tác động ra số cây, số km xe máy"],
  },
  {
    path: "/u/me",
    role: "user",
    icon: "👤",
    chip: "Tôi",
    nav: true,
    title: "Hồ sơ, huy hiệu, cài đặt",
    why: "Thấy thành tích của mình thì muốn giữ chuỗi.",
    points: ["10 huy hiệu có vòng tiến độ", "Lịch sử bài đăng và giao dịch", "Bật/tắt mô phỏng người gom nhận đơn"],
  },
  // ---------- Người thu gom ----------
  {
    path: "/c",
    role: "collector",
    icon: "🗺️",
    chip: "Bản đồ",
    nav: true,
    title: "Thấy ngay chỗ nào nhiều hàng",
    why: "Đạp xe cả buổi rao “ve chai đây” mà không biết nhà nào có đồ.",
    points: ["Vùng màu theo giá trị ước tính", "Ghim ⚠️ báo trước điểm có kính vỡ, kim tiêm, pin phồng", "Đọc to bằng giọng nói cho cô chú lớn tuổi"],
    tryIt: "Bấm “Gợi ý lộ trình”",
  },
  {
    path: "/c/route",
    role: "collector",
    icon: "🧭",
    chip: "Lộ trình",
    nav: true,
    title: "Lộ trình kiếm nhiều nhất trong giờ có",
    why: "Đi theo cảm tính thì tốn sức, đầy xe giữa đường.",
    points: ["Chọn điểm + thứ tự đi để thu nhập cao nhất", "Tính sức chở của xe và quỹ thời gian", "Kết thúc tại vựa đối tác để bán luôn"],
    tryIt: "Chọn xe đạp, 1h30 rồi bấm Bắt đầu",
  },
  {
    path: "/c/trip",
    role: "collector",
    icon: "🚲",
    chip: "Chuyến",
    title: "Từng điểm, từng bước",
    why: "Cầm điện thoại vừa đạp xe vừa tìm nhà rất khó.",
    points: ["Điểm tiếp theo, chỉ đường, địa chỉ đã mở", "Quét QR bàn giao: người dân được cộng Hạt ngay"],
  },
  {
    path: "/c/team",
    role: "collector",
    icon: "👥",
    chip: "Tổ",
    nav: true,
    title: "Tổ trưởng chia đơn bằng một nút",
    why: "Tổ ve chai ở Huế chia đơn qua điện thoại, dễ trùng, dễ sót.",
    points: ["Ưu tiên đơn giá trị cao cho người gần nhất", "Cân theo sức chở từng thành viên", "Thành viên không có smartphone vẫn được giao việc"],
    tryIt: "Bấm “Chia đơn cho cả tổ”",
  },
  {
    path: "/c/earnings",
    role: "collector",
    icon: "💵",
    chip: "Thu nhập",
    nav: true,
    title: "Biết mình kiếm được bao nhiêu mỗi giờ",
    why: "Không ghi chép thì không biết tuyến nào đáng đi.",
    points: ["Mục tiêu ngày, biểu đồ 7/14 ngày", "Thu nhập trên giờ theo từng chuyến"],
  },
  {
    path: "/c/me",
    role: "collector",
    icon: "👤",
    chip: "Tôi",
    nav: true,
    title: "Hồ sơ người thu gom",
    why: "Uy tín giúp người dân yên tâm giao đồ.",
    points: ["Đánh giá, số chuyến đã hoàn tất", "Cài đặt phương tiện và khu vực hoạt động"],
  },
  // ---------- Đối tác ----------
  {
    path: "/p",
    role: "partner",
    icon: "🏢",
    chip: "Bảng EPR",
    nav: true,
    title: "Số liệu tái chế đã xác minh cho EPR",
    why: "Nhà sản xuất bao bì phải chứng minh tỷ lệ tái chế bắt buộc.",
    points: ["Chỉ tính giao dịch đã quét QR", "Sản lượng theo khu, thu nhập người thu gom", "Xuất CSV nhật ký truy xuất"],
    tryIt: "Thử nút Xuất CSV",
  },
  {
    path: "/u/fund",
    role: "user",
    icon: "🤲",
    chip: "Quỹ Tấm lòng",
    title: "Hạt xanh thành đồ bảo hộ cho cô chú",
    why: "Người nhặt ve chai làm việc với kính vỡ, mưa lũ, không bảo hiểm — mà gần như không ai lo cho họ.",
    points: ["Góp Hạt → nhãn hàng tài trợ đổi thành găng tay, áo mưa, khám sức khoẻ", "Không làm tụt cây hay mốc quà của người góp", "Nhật ký trao tận tay, có ảnh và chữ ký nhận"],
    tryIt: "Bấm “Góp Hạt” ở Găng tay chống cắt",
  },
  // ---------- Tác động ----------
  {
    path: "/impact",
    role: "all",
    icon: "🌍",
    chip: "Tác động",
    title: "Tác động đo được, không tự khai",
    why: "Rác tái chế được vẫn ra bãi chôn lấp, còn người thu gom làm việc thiếu an toàn và thiếu thông tin.",
    points: ["Môi trường: tấn ve chai được tái chế, CO₂ tránh được", "Sinh kế: thu nhập của người thu gom", "An toàn: cảnh báo mối nguy trước khi tới lấy"],
    tryIt: "Kéo thanh “Số hộ tham gia” để xem dự phóng",
  },
];

function findIntro(pathname: string) {
  // ưu tiên mẫu dài/cụ thể hơn
  return [...INTROS].sort((a, b) => b.path.length - a.path.length).find((i) => matchPath({ path: i.path, end: true }, pathname));
}

export function IntroPanel() {
  const { pathname } = useLocation();
  const nav = useNavigate();
  const role = useApp((s) => s.role);
  const onboarded = useApp((s) => s.onboarded);
  const t = useT();
  const cur = findIntro(pathname) ?? INTROS[0];
  // Chip theo vai của màn đang xem (vào thẳng URL chưa onboarding vẫn có).
  const chipRole = cur.role !== "all" ? cur.role : onboarded ? role : null;
  const chips = chipRole ? INTROS.filter((i) => i.nav && i.role === chipRole) : [];

  return (
    <div className="mt-7">
      <AnimatePresence mode="wait">
        <motion.div
          key={cur.path}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.22, ease: "easeOut" }}
          className="rounded-3xl bg-white/[0.07] ring-1 ring-white/10 p-5"
        >
          <div className="flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-white/55">
            <span className="text-[18px] leading-none">{cur.icon}</span>
            {t("Bạn đang xem")}: {t(cur.chip)}
          </div>
          <h2 className="mt-2.5 text-[23px] leading-tight font-extrabold tracking-tight">{t(cur.title)}</h2>
          <p className="mt-2 text-[14px] leading-snug text-sun-300">{t(cur.why)}</p>
          <ul className="mt-4 space-y-2 text-[14px] text-white/90">
            {cur.points.map((p) => (
              <li key={p} className="flex gap-2.5">
                <span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-brand-300" />
                {t(p)}
              </li>
            ))}
          </ul>
          {cur.tryIt && (
            <div className="mt-4 inline-flex items-center gap-2 rounded-full bg-sun-300/15 px-3 py-1.5 text-[12.5px] font-semibold text-sun-100">
              👉 {t("Thử")}: {t(cur.tryIt)}
            </div>
          )}
        </motion.div>
      </AnimatePresence>

      {chips.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-1.5">
          {chips.map((c) => {
            const active = c.path === cur.path;
            return (
              <button
                key={c.path}
                onClick={() => nav(c.path)}
                className={cx(
                  "h-8 rounded-full px-3 text-[12.5px] font-semibold transition",
                  active ? "bg-white text-brand-800" : "bg-white/10 text-white/80 hover:bg-white/20",
                )}
              >
                {c.icon} {t(c.chip)}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
