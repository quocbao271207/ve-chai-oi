import { motion } from "motion/react";
import { ArrowLeft, BadgeCheck, HandCoins, Leaf, Recycle, ShieldAlert, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Screen } from "../components/Shell";
import { LangSwitch } from "../components/LangSwitch";
import { cx } from "../components/ui";
import { useT } from "../i18n";
import { impactEquivalents } from "../lib/gamification";
import { MATERIALS, type MaterialId } from "../lib/materials";
import { AREA_BOARD } from "../lib/seed";
import { statsFrom, useApp } from "../lib/store";
import { decimal, kg, num, vnd } from "../lib/format";

/** Tỷ trọng khối lượng các loại trong dữ liệu thí điểm (minh hoạ) — giống bảng Đối tác. */
const MIX: Partial<Record<MaterialId, number>> = { carton: 0.31, paper: 0.18, pet: 0.14, can: 0.08, glass: 0.11, hdpe: 0.06, metal: 0.09, ewaste: 0.015, tetra: 0.012, battery: 0.003 };
const mixAvg = (f: (id: MaterialId) => number) => (Object.entries(MIX) as [MaterialId, number][]).reduce((a, [id, s]) => a + s * f(id), 0);
/** VNĐ/kg và kg CO₂e/kg trung bình theo thành phần ve chai thí điểm. */
const VALUE_PER_KG = mixAvg((id) => MATERIALS[id].pricePerKg);
const CO2_PER_KG = mixAvg((id) => MATERIALS[id].co2PerKg);

const PROBLEMS: { icon: string; stat: string; text: string; src: { label: string; url: string }[] }[] = [
  {
    icon: "🗑️",
    stat: "10–12 tấn/ngày",
    text: "rác nhựa và nilon thải ra ở Huế — phần lớn là thứ vựa ve chai vẫn mua được nếu được phân loại.",
    src: [
      { label: "Tạp chí Công Thương", url: "https://tapchicongthuong.vn/dich-vu-muon-va-tra-tui-mua-sam-cho-khach-du-lich-nham-giam-rac-thai-nhua-mot-lan-tai-thanh-pho-hue-113069.htm" },
      { label: "Báo Lào Cai", url: "https://baolaocai.vn/xay-dung-diem-den-du-lich-khong-rac-thai-nhua-tai-thua-thien-hue-post388030.html" },
    ],
  },
  {
    icon: "🩹",
    stat: "246 người nhặt rác",
    text: "được khảo sát ở TP.HCM: bệnh da, phổi, chấn thương do vật sắc là phổ biến. Người thu gom không biết trước trong bao có gì.",
    src: [{ label: "VietnamNet", url: "https://vietnamnet.vn/en/waste-removal-workers-face-multiple-serious-health-risks-E15494.html" }],
  },
  {
    icon: "☣️",
    stat: "Khó nhất",
    text: "rác nguy hại hộ gia đình (pin, bình xịt, hoá chất) là nhóm người dân Huế phân loại sai nhiều nhất.",
    src: [{ label: "Tạp chí Môi trường", url: "https://vjol.info.vn/vea/article/download/133890/110034" }],
  },
];

export default function Impact() {
  const t = useT();
  const nav = useNavigate();
  const txs = useApp((s) => s.txs);
  const posts = useApp((s) => s.posts);
  const earnings = useApp((s) => s.earnings);
  const [households, setHouseholds] = useState(10000);

  const live = statsFrom(txs);
  const pilotKg = AREA_BOARD.reduce((a, b) => a + b.kg, 0) + live.kg; // kg / tháng
  const pilotHH = AREA_BOARD.reduce((a, b) => a + b.members, 0);
  const kgPerHH = pilotKg / pilotHH;
  const pilotCo2 = pilotKg * CO2_PER_KG;
  const avgDay = earnings.reduce((a, e) => a + e.value, 0) / Math.max(1, earnings.length);
  const withHazard = posts.filter((p) => p.hazards?.length).length;
  const severe = posts.filter((p) => p.hazards?.some((h) => ["needle", "gas", "swollen_battery", "chemical"].includes(h))).length;

  const proj = useMemo(() => {
    const kgYear = households * kgPerHH * 12;
    return { tonnes: kgYear / 1000, co2: (kgYear * CO2_PER_KG) / 1000, income: kgYear * VALUE_PER_KG };
  }, [households, kgPerHH]);
  const eq = impactEquivalents(proj.co2 * 1000, proj.tonnes * 1000);

  return (
    <Screen tabs={false} className="pb-10">
      <div className="bg-[radial-gradient(600px_300px_at_20%_0%,#13855A_0%,#0A5638_60%,#07432C_100%)] text-white px-5 pt-5 pb-14 rounded-b-[34px]">
        <div className="flex items-center gap-2">
          <button aria-label={t("Quay lại")} onClick={() => (history.length > 1 ? nav(-1) : nav("/"))} className="size-9 rounded-full bg-white/10 grid place-items-center">
            <ArrowLeft size={18} />
          </button>
          <div className="flex-1 text-[12px] uppercase tracking-wider font-bold text-white/60">{t("Tác động")}</div>
          <LangSwitch dark />
        </div>
        <h1 className="text-[24px] leading-tight font-extrabold tracking-tight mt-3">{t("Mỗi tấm ảnh giữ ve chai khỏi bãi rác — và đưa tiền tới tay cô chú ve chai")}</h1>
        <p className="text-[13px] text-white/70 mt-2">{t("Ba chỉ số chúng tôi tối ưu: rác được tái chế, thu nhập người thu gom, và an toàn khi thu gom.")}</p>
      </div>

      {/* Ba trụ cột */}
      <div className="px-4 -mt-9 grid grid-cols-2 gap-2">
        {[
          { icon: <Recycle size={18} />, label: t("Ve chai được tái chế / tháng"), value: `${decimal(pilotKg / 1000, 1)} ${t("tấn")}`, sub: t("{n} hộ thí điểm", { n: num(pilotHH) }) },
          { icon: <Leaf size={18} />, label: t("CO₂ tránh được / tháng"), value: `${decimal(pilotCo2 / 1000, 1)} ${t("tấn")}`, sub: t("theo hệ số tái chế từng loại") },
          { icon: <HandCoins size={18} />, label: t("Thu nhập người thu gom"), value: `${vnd(avgDay)}`, sub: t("trung bình mỗi ngày") },
          { icon: <ShieldAlert size={18} />, label: t("Cảnh báo an toàn gửi trước"), value: num(withHazard), sub: t("{n} mối nguy nặng", { n: severe }) },
        ].map((k, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="rounded-3xl bg-white p-3.5 shadow-[var(--shadow-card)] ring-1 ring-line/60">
            <div className={cx("size-8 rounded-xl grid place-items-center", i === 3 ? "bg-flame-100 text-flame-500" : "bg-brand-50 text-brand-700")}>{k.icon}</div>
            <div className="text-[19px] font-extrabold tnum mt-2 leading-tight">{k.value}</div>
            <div className="text-[11.5px] font-semibold text-ink-2 leading-tight mt-0.5">{k.label}</div>
            <div className="text-[10.5px] text-ink-3">{k.sub}</div>
          </motion.div>
        ))}
      </div>

      <div className="px-4">
        {/* Vấn đề */}
        <h2 className="text-[16px] font-bold mt-6">{t("Vấn đề có thật ở Huế")}</h2>
        <div className="mt-2.5 space-y-2">
          {PROBLEMS.map((p) => (
            <div key={p.stat} className="bg-white rounded-3xl ring-1 ring-line/60 p-3.5 flex gap-3">
              <div className="text-[26px] leading-none">{p.icon}</div>
              <div className="min-w-0">
                <div className="text-[15px] font-extrabold">{t(p.stat)}</div>
                <div className="text-[12.5px] text-ink-2">{t(p.text)}</div>
                <div className="text-[10.5px] text-ink-3 mt-1">
                  {t("Nguồn")}:{" "}
                  {p.src.map((s, i) => (
                    <span key={s.url}>
                      {i > 0 && ", "}
                      <a href={s.url} target="_blank" rel="noreferrer" className="underline underline-offset-2">
                        {s.label}
                      </a>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Vòng tác động */}
        <h2 className="text-[16px] font-bold mt-6">{t("App tạo tác động thế nào")}</h2>
        <ol className="mt-2.5 bg-white rounded-3xl ring-1 ring-line/60 p-4 space-y-3">
          {[
            ["📸", "Chụp ảnh → AI đếm và định giá", "Người dân biết đống đồ đáng bao nhiêu, nên giữ lại thay vì vứt. AI chạy ngay trên máy, không cần mạng."],
            ["🛡️", "Đánh dấu mối nguy trước khi giao", "Kính vỡ, kim tiêm, pin phồng được báo trước; người thu gom mang găng, giọng nói đọc cảnh báo."],
            ["🗺️", "Lộ trình tối ưu cho người thu gom", "Chọn điểm và thứ tự đi để thu nhập cao nhất mà không quá tải, kết thúc ở vựa trả giá tốt."],
            ["✅", "Chỉ tính khi quét QR bàn giao", "Hạt xanh và số liệu EPR chỉ cộng khi người thu gom/vựa xác nhận — không tự khai."],
          ].map(([icon, title, text], i) => (
            <li key={i} className="flex gap-3">
              <span className="size-9 shrink-0 rounded-xl bg-paper grid place-items-center text-[18px]">{icon}</span>
              <div>
                <div className="text-[13.5px] font-bold">{t(title)}</div>
                <div className="text-[12px] text-ink-2">{t(text)}</div>
              </div>
            </li>
          ))}
        </ol>

        {/* Dự phóng */}
        <h2 className="text-[16px] font-bold mt-6 flex items-center gap-1.5">
          <Sparkles size={16} className="text-brand-600" /> {t("Nếu mở rộng ra cả thành phố")}
        </h2>
        <div className="mt-2.5 bg-ink text-white rounded-3xl p-4">
          <div className="flex items-baseline justify-between">
            <span className="text-[12.5px] text-white/70">{t("Số hộ tham gia")}</span>
            <span className="text-[20px] font-extrabold tnum">{num(households)}</span>
          </div>
          <input
            type="range"
            min={1000}
            max={50000}
            step={1000}
            value={households}
            onChange={(e) => setHouseholds(Number(e.target.value))}
            aria-label={t("Số hộ tham gia")}
            className="w-full mt-2 accent-[#F5B82E]"
          />
          <div className="grid grid-cols-3 gap-2 mt-3">
            <div className="rounded-2xl bg-white/10 p-2.5">
              <div className="text-[17px] font-extrabold tnum">{num(proj.tonnes)}</div>
              <div className="text-[10.5px] text-white/65">{t("tấn tái chế / năm")}</div>
            </div>
            <div className="rounded-2xl bg-white/10 p-2.5">
              <div className="text-[17px] font-extrabold tnum">{num(proj.co2)}</div>
              <div className="text-[10.5px] text-white/65">{t("tấn CO₂e / năm")}</div>
            </div>
            <div className="rounded-2xl bg-sun-500 text-ink p-2.5">
              <div className="text-[17px] font-extrabold tnum">{decimal(proj.income / 1e9, 1)} {t("tỷ")}</div>
              <div className="text-[10.5px] text-ink/70">{t("đồng cho người thu gom / năm")}</div>
            </div>
          </div>
          <div className="mt-3 space-y-1">
            {eq.map((e) => (
              <div key={e.label} className="text-[12px] text-white/80">
                {e.emoji} {t(e.label, { n: num(Number(e.vars.n)) })}
              </div>
            ))}
          </div>
          <p className="text-[10.5px] text-white/55 mt-3">
            {t("Giả định: mỗi hộ {kg}/tháng như dữ liệu thí điểm; giá trị ≈{v}/kg theo giá vựa tham khảo; CO₂ ≈{c} kg/kg theo thành phần ve chai.", {
              kg: kg(kgPerHH),
              v: vnd(VALUE_PER_KG),
              c: decimal(CO2_PER_KG, 2),
            })}
          </p>
        </div>

        {/* Đo lường */}
        <div className="mt-4 rounded-3xl bg-brand-50 p-4 flex gap-3">
          <BadgeCheck size={22} className="text-brand-700 shrink-0" />
          <div className="text-[12px] text-ink-2">
            <b className="text-ink">{t("Cách chúng tôi đo")}</b> — {t("mỗi kg được ghi khi người thu gom quét mã QR bàn giao và khi vựa cân. Ảnh trùng bị phát hiện bằng hash. Số liệu trong bản demo là minh hoạ; khi chạy thật, mọi con số trên lấy từ giao dịch đã xác minh.")}
          </div>
        </div>
      </div>
    </Screen>
  );
}
