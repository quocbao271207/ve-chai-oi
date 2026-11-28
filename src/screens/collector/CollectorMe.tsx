import { ChevronRight, Repeat2, ShieldCheck, Star } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Screen } from "../../components/Shell";
import { LangSwitch } from "../../components/LangSwitch";
import { Toggle } from "../user/Me";
import { Volume2 } from "lucide-react";
import { SectionTitle, StatBox } from "../../components/ui";
import { BUYERS, ME_COLLECTOR } from "../../lib/seed";
import { useApp } from "../../lib/store";
import { VEHICLES } from "../../lib/routing";
import { vnd } from "../../lib/format";
import { useT } from "../../i18n";

const REVIEWS = [
  { who: "Nhà chị Thu", text: "Cô tới đúng giờ, còn phụ gấp thùng carton giúp nhà mình.", stars: 5 },
  { who: "Quán cơm hến O Mai", text: "Lấy lon mỗi chiều, gọn gàng sạch sẽ.", stars: 5 },
  { who: "Anh Khoa", text: "Cô vui tính lắm!", stars: 5 },
];

export default function CollectorMe() {
  const nav = useNavigate();
  const setRole = useApp((s) => s.setRole);
  const voiceOn = useApp((s) => s.voiceOn);
  const bigText = useApp((s) => s.bigText);
  const setBigText = useApp((s) => s.setBigText);
  const setVoice = useApp((s) => s.setVoice);
  const earnings = useApp((s) => s.earnings);
  const t = useT();
  const month = earnings.reduce((a, e) => a + e.value, 0);
  const c = ME_COLLECTOR;

  return (
    <Screen>
      <div className="bg-brand-700 text-white px-5 pt-7 pb-14 rounded-b-[36px]">
        <div className="flex items-center gap-4">
          <div className="size-20 rounded-[28px] bg-white/15 grid place-items-center text-[44px]">{c.avatar}</div>
          <div>
            <div className="text-[22px] font-extrabold">{t(c.name)}</div>
            <div className="text-[13px] text-white/75">
              {VEHICLES[c.vehicle].emoji} {t(VEHICLES[c.vehicle].label)} · {t("khu {area}", { area: c.area })}
            </div>
            <div className="flex items-center gap-1 mt-1 text-[13px] font-bold">
              <Star size={14} className="fill-sun-500 text-sun-500" /> {t("{rating} · {trips} chuyến · {years} năm nghề", { rating: c.rating, trips: c.trips, years: c.years })}
            </div>
          </div>
        </div>
      </div>
      <div className="px-4 -mt-8 grid grid-cols-2 gap-2">
        <StatBox label={t("Thu nhập 2 tuần")} value={vnd(month)} tone="sun" />
        <StatBox label={t("Đánh giá")} value={`${c.rating} ★`} sub={t("từ 248 hộ gia đình")} tone="brand" />
      </div>
      <div className="px-4">
        <SectionTitle>{t("Hàng xóm nói gì về cô")}</SectionTitle>
        <div className="space-y-2">
          {REVIEWS.map((r) => (
            <div key={r.who} className="bg-white rounded-2xl p-3.5 ring-1 ring-line/60">
              <div className="flex items-center justify-between">
                <div className="text-[13px] font-bold">{t(r.who)}</div>
                <div className="text-[12px] text-sun-600">{"★".repeat(r.stars)}</div>
              </div>
              <div className="text-[12.5px] text-ink-2 mt-1">“{t(r.text)}”</div>
            </div>
          ))}
        </div>
        <SectionTitle>{t("Vựa đối tác quen")}</SectionTitle>
        <div className="bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/60">
          {BUYERS.filter((b) => b.partner)
            .slice(0, 3)
            .map((b) => (
              <div key={b.id} className="flex items-center gap-3 p-3">
                <div className="size-10 rounded-xl bg-brand-100 grid place-items-center">🏪</div>
                <div className="flex-1">
                  <div className="text-[13.5px] font-semibold">{b.name}</div>
                  <div className="text-[11.5px] text-ink-3">
                    {t("Lon nhôm {v}/kg", { v: vnd(b.prices.can ?? 0) })} · {b.hours}
                  </div>
                </div>
              </div>
            ))}
        </div>
        <SectionTitle>{t("Cài đặt")}</SectionTitle>
        <div className="bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/60">
          <div className="flex items-center gap-3 p-3.5">
            <span className="text-[20px]">🌐</span>
            <div className="flex-1 text-[13.5px] font-semibold">{t("Ngôn ngữ")}</div>
            <LangSwitch />
          </div>
          <div className="flex items-center gap-3 p-3.5">
            <Volume2 size={20} className="text-sun-600" />
            <div className="flex-1">
              <div className="text-[13.5px] font-semibold">{t("Đọc to điểm tiếp theo")}</div>
              <div className="text-[11.5px] text-ink-3">{t("Tự đọc địa chỉ và đồ cần lấy khi đang chạy chuyến")}</div>
            </div>
            <Toggle on={voiceOn} onChange={setVoice} />
          </div>
          <div className="flex items-center gap-3 p-3.5">
            <span className="w-5 text-center text-[17px] font-extrabold text-sun-600">A</span>
            <div className="flex-1">
              <div className="text-[13.5px] font-semibold">{t("Chữ to, dễ đọc")}</div>
              <div className="text-[11.5px] text-ink-3">{t("Phóng to toàn bộ giao diện cho mắt kém, đeo kính")}</div>
            </div>
            <Toggle on={bigText} onChange={setBigText} />
          </div>
          <button
            onClick={() => {
              setRole("user");
              nav("/u");
            }}
            className="w-full flex items-center gap-3 p-3.5 text-left"
          >
            <Repeat2 size={20} className="text-brand-600" />
            <div className="flex-1 text-[13.5px] font-semibold">{t("Chuyển sang vai trò Người dùng")}</div>
            <ChevronRight size={18} className="text-ink-3" />
          </button>
          <div className="flex items-center gap-3 p-3.5">
            <ShieldCheck size={20} className="text-sky-600" />
            <div className="flex-1 text-[12.5px] text-ink-2">{t("Số điện thoại của cô được ẩn — hộ gia đình chỉ liên lạc qua ứng dụng.")}</div>
          </div>
        </div>
      </div>
    </Screen>
  );
}
