import { motion } from "motion/react";
import { TrendingUp } from "lucide-react";
import { useState } from "react";
import { Screen } from "../../components/Shell";
import { Progress, Segmented, StatBox, TopBar, cx } from "../../components/ui";
import { useApp } from "../../lib/store";
import { kg, num, vnd } from "../../lib/format";
import { useT } from "../../i18n";

const DOW = ["CN", "T2", "T3", "T4", "T5", "T6", "T7"];
const GOAL = 150000;

export default function Earnings() {
  const earnings = useApp((s) => s.earnings);
  const t = useT();
  const [range, setRange] = useState<"7" | "14">("7");
  const today = new Date().toISOString().slice(0, 10);
  const td = earnings.find((e) => e.date === today) ?? { date: today, value: 0, kg: 0, stops: 0, km: 0 };
  const days = earnings.slice(-Number(range));
  const max = Math.max(1, ...days.map((d) => d.value));
  const sum = days.reduce((a, d) => a + d.value, 0);
  const sumKg = days.reduce((a, d) => a + d.kg, 0);
  const prev = earnings.slice(-Number(range) * 2, -Number(range)).reduce((a, d) => a + d.value, 0);
  const growth = prev ? (sum - prev) / prev : 0;

  return (
    <Screen>
      <TopBar title={t("Thu nhập")} back={false} />
      <div className="px-4">
        <div className="rounded-[28px] bg-ink text-white p-5 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 size-40 rounded-full bg-white/5" />
          <div className="text-[12.5px] text-white/65 font-semibold">{t("Hôm nay")}</div>
          <div className="text-[36px] font-extrabold tnum tracking-tight">{vnd(td.value)}</div>
          <div className="mt-2">
            <Progress value={td.value / GOAL} color="#F5B82E" track="rgb(255 255 255 / .15)" />
            <div className="text-[12px] text-white/70 mt-1.5">
              {t("Mục tiêu {v}", { v: vnd(GOAL) })} · {td.value >= GOAL ? t("Đã đạt 🎉") : t("còn {v}", { v: vnd(GOAL - td.value) })}
            </div>
          </div>
          <div className="grid grid-cols-3 gap-2 mt-4">
            <div className="rounded-2xl bg-white/10 p-2.5">
              <div className="text-[16px] font-extrabold tnum">{td.stops}</div>
              <div className="text-[10.5px] text-white/60">{t("điểm đã lấy")}</div>
            </div>
            <div className="rounded-2xl bg-white/10 p-2.5">
              <div className="text-[16px] font-extrabold tnum">{kg(td.kg)}</div>
              <div className="text-[10.5px] text-white/60">{t("ve chai")}</div>
            </div>
            <div className="rounded-2xl bg-white/10 p-2.5">
              <div className="text-[16px] font-extrabold tnum">{td.km.toFixed(1).replace(".", ",")}km</div>
              <div className="text-[10.5px] text-white/60">{t("quãng đường")}</div>
            </div>
          </div>
        </div>

        <div className="mt-5 flex items-center justify-between">
          <div className="text-[16px] font-bold">{t("Thống kê")}</div>
          <div className="w-[160px]">
            <Segmented value={range} onChange={setRange} options={[{ value: "7", label: t("7 ngày") }, { value: "14", label: t("14 ngày") }]} />
          </div>
        </div>
        <div className="mt-3 bg-white rounded-3xl p-4 ring-1 ring-line/60 shadow-[var(--shadow-card)]">
          <div className="flex items-baseline gap-2">
            <div className="text-[24px] font-extrabold tnum">{vnd(sum)}</div>
            {growth !== 0 && (
              <span className={cx("text-[12px] font-bold flex items-center gap-0.5", growth > 0 ? "text-brand-600" : "text-flame-500")}>
                <TrendingUp size={13} /> {growth > 0 ? "+" : ""}
                {Math.round(growth * 100)}%
              </span>
            )}
          </div>
          <div className="text-[12px] text-ink-3">{t("{kg} ve chai · TB {v}/ngày", { kg: kg(sumKg), v: vnd(sum / days.length) })}</div>
          <div className="flex items-end gap-1.5 h-[140px] mt-4">
            {days.map((d, i) => {
              const isToday = d.date === today;
              return (
                <div key={d.date} className="flex-1 flex flex-col items-center gap-1 h-full justify-end group">
                  <div className="text-[9.5px] font-bold text-ink-3 opacity-0 group-hover:opacity-100 tnum">{Math.round(d.value / 1000)}k</div>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${Math.max(4, (d.value / max) * 100)}%` }}
                    transition={{ delay: i * 0.03, duration: 0.6 }}
                    className={cx("w-full rounded-lg", isToday ? "bg-sun-500" : "bg-brand-500")}
                  />
                  <div className={cx("text-[10px] font-semibold", isToday ? "text-ink" : "text-ink-3")}>{t(DOW[new Date(d.date).getDay()])}</div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <StatBox label={t("Thu nhập / giờ (TB)")} value={vnd((sum / Math.max(1, days.reduce((a, d) => a + d.stops * 6 + d.km * 6, 0))) * 60)} tone="sun" />
          <StatBox label={t("Tổng điểm đã lấy")} value={num(days.reduce((a, d) => a + d.stops, 0))} tone="brand" />
        </div>
        <div className="mt-3 rounded-3xl bg-brand-50 p-4 text-[12.5px] text-ink-2">
          💡 {t("Nhờ lộ trình gợi ý, cô đi ít hơn khoảng")} <b className="text-ink">30%</b> {t("quãng đường so với đi dò từng con hẻm (ước tính trên dữ liệu demo).")}
        </div>
      </div>
    </Screen>
  );
}
