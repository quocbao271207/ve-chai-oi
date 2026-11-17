import { motion } from "motion/react";
import { useState } from "react";
import { Screen } from "../../components/Shell";
import { Progress, Segmented, TopBar, cx } from "../../components/ui";
import { AREA_BOARD, SCHOOLS, seedNeighbors } from "../../lib/seed";
import { useApp, useStats } from "../../lib/store";
import { num, decimal } from "../../lib/format";
import { useT } from "../../i18n";

export default function Leaderboard() {
  const t = useT();
  const profile = useApp((s) => s.profile);
  const stats = useStats();
  const [tab, setTab] = useState<"people" | "areas" | "schools">("people");
  const people = [...seedNeighbors(), { name: profile.name, area: profile.area, points: stats.points, avatar: profile.avatar, me: true }]
    .map((p) => ({ me: false, ...p }))
    .sort((a, b) => b.points - a.points);
  const areas = AREA_BOARD.map((a) => (a.area === profile.area ? { ...a, kg: a.kg + Math.round(stats.kg) } : a)).sort((a, b) => b.kg - a.kg);
  const podium = [people[1], people[0], people[2]];
  const maxKg = areas[0].kg;

  return (
    <Screen>
      <TopBar title={t("Bảng xếp hạng")} />
      <div className="px-4">
        <Segmented
          value={tab}
          onChange={setTab}
          options={[
            { value: "people", label: t("Hàng xóm {area}", { area: profile.area }) },
            { value: "areas", label: t("Các khu ở Huế") },
            { value: "schools", label: t("Trường học") },
          ]}
        />
      </div>

      {tab === "schools" && (
        <div className="px-4 mt-5 space-y-2">
          <div className="rounded-3xl bg-sky-600 text-white p-4 mb-3">
            <div className="text-[12px] text-white/75 font-semibold">{t("Giải Trường học xanh")}</div>
            <div className="text-[16px] font-bold mt-0.5">{t("Học sinh mang ve chai từ nhà tới trường, tính kg cho lớp và trường của mình 🎒")}</div>
          </div>
          {SCHOOLS.map((sc, i) => (
            <div key={sc.name} className="bg-white rounded-2xl p-3.5 ring-1 ring-line/60">
              <div className="flex items-center gap-3">
                <div className={cx("size-8 rounded-xl grid place-items-center text-[13px] font-extrabold", i === 0 ? "bg-sun-500" : i < 3 ? "bg-sky-100 text-sky-600" : "bg-paper text-ink-3")}>{i + 1}</div>
                <div className="text-[20px]">{sc.emoji}</div>
                <div className="flex-1">
                  <div className="text-[14px] font-bold">{t(sc.name)}</div>
                  <div className="text-[11.5px] text-ink-3">{t("{n} học sinh · {kg}kg/em", { n: num(sc.students), kg: decimal(sc.kg / sc.students, 2) })}</div>
                </div>
                <div className="text-[14px] font-extrabold tnum">{num(sc.kg)}kg</div>
              </div>
              <Progress value={sc.kg / SCHOOLS[0].kg} className="mt-2.5" h={6} color="#1E63B5" track="#E3EEFB" />
            </div>
          ))}
          <p className="text-[11.5px] text-ink-3 text-center pt-1">{t("Tên trường là minh hoạ. Trường thắng mỗi học kỳ nhận bộ thùng phân loại rác và quỹ khuyến học.")}</p>
        </div>
      )}

      {tab === "schools" ? null : tab === "people" ? (
        <>
          <div className="flex items-end justify-center gap-3 px-6 mt-8">
            {podium.map((p, i) => {
              const place = [2, 1, 3][i];
              const h = [96, 128, 76][i];
              return (
                <div key={p.name} className="flex-1 flex flex-col items-center">
                  <div className={cx("relative rounded-full grid place-items-center bg-white ring-4", place === 1 ? "size-16 text-[32px] ring-sun-500" : "size-13 text-[26px] ring-line", p.me && "ring-brand-500")}>
                    {p.avatar}
                    {place === 1 && <span className="absolute -top-5 text-[22px]">👑</span>}
                  </div>
                  <div className="text-[12.5px] font-bold mt-1.5 truncate max-w-full">{p.me ? t("Bạn") : t(p.name)}</div>
                  <div className="text-[11px] text-ink-3 tnum">{t("{n} Hạt", { n: num(p.points) })}</div>
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: h }}
                    transition={{ delay: 0.1 * i, type: "spring", damping: 15 }}
                    className={cx("w-full mt-2 rounded-t-2xl grid place-items-start justify-center pt-2 text-[22px] font-extrabold", place === 1 ? "bg-sun-500 text-ink" : place === 2 ? "bg-brand-300 text-brand-900" : "bg-flame-100 text-flame-500")}
                  >
                    {place}
                  </motion.div>
                </div>
              );
            })}
          </div>
          <div className="px-4 -mt-1">
            <div className="bg-white rounded-3xl ring-1 ring-line/60 shadow-[var(--shadow-card)] divide-y divide-line/60">
              {people.slice(3).map((p, i) => (
                <div key={p.name} className={cx("flex items-center gap-3 px-4 py-3", p.me && "bg-brand-50")}>
                  <div className="w-6 text-[13px] font-bold text-ink-3 tnum">{i + 4}</div>
                  <div className="size-9 rounded-full bg-paper grid place-items-center text-[18px]">{p.avatar}</div>
                  <div className="flex-1 text-[14px] font-semibold">{p.me ? t("{name} (Bạn)", { name: p.name }) : t(p.name)}</div>
                  <div className="text-[13px] font-bold tnum">{num(p.points)}</div>
                </div>
              ))}
            </div>
            <p className="text-[11.5px] text-ink-3 text-center mt-3">{t("Bảng xếp hạng làm mới vào thứ Hai hằng tuần · Top 3 nhận thêm 100 Hạt")}</p>
          </div>
        </>
      ) : (
        <div className="px-4 mt-5 space-y-2">
          <div className="rounded-3xl bg-brand-700 text-white p-4 mb-3">
            <div className="text-[12px] text-white/70 font-semibold">{t("Cuộc đua giữa các khu")}</div>
            <div className="text-[16px] font-bold mt-0.5">{t("Khu dẫn đầu tháng này được tài trợ 1 điểm thu gom cố định 🏆")}</div>
          </div>
          {areas.map((a, i) => (
            <div key={a.area} className={cx("bg-white rounded-2xl p-3.5 ring-1", a.area === profile.area ? "ring-brand-500" : "ring-line/60")}>
              <div className="flex items-center gap-3">
                <div className={cx("size-8 rounded-xl grid place-items-center text-[13px] font-extrabold", i === 0 ? "bg-sun-500" : i < 3 ? "bg-brand-100 text-brand-800" : "bg-paper text-ink-3")}>{i + 1}</div>
                <div className="flex-1">
                  <div className="text-[14px] font-bold">
                    {a.area} {a.area === profile.area && <span className="text-brand-700 text-[12px]">{t("· khu của bạn")}</span>}
                  </div>
                  <div className="text-[11.5px] text-ink-3">{t("{n} thành viên", { n: a.members })}</div>
                </div>
                <div className="text-[14px] font-extrabold tnum">{num(a.kg)}kg</div>
              </div>
              <Progress value={a.kg / maxKg} className="mt-2.5" h={6} />
            </div>
          ))}
        </div>
      )}
    </Screen>
  );
}
