import { motion } from "motion/react";
import { Camera, ChevronRight, Flame, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Plant } from "../../components/Plant";
import { BagCard } from "../../components/BagCard";
import { Screen } from "../../components/Shell";
import { ItemsCollage, MaterialIcon, Progress, SectionTitle, cx } from "../../components/ui";
import { MILESTONES, impactEquivalents, lastNWeeks, levelOf } from "../../lib/gamification";
import { MATERIALS, MATERIAL_LIST } from "../../lib/materials";
import { COLLECTORS, seedNeighbors } from "../../lib/seed";
import { activeWeeks, challengeProgress, useApp, useStats } from "../../lib/store";
import { greeting, kg, num, timeAgo, vnd } from "../../lib/format";
import type { Post } from "../../lib/types";
import { useT } from "../../i18n";

function StatusSteps({ p }: { p: Post }) {
  const t = useT();
  const idx = p.status === "open" ? 0 : p.status === "claimed" ? 1 : 2;
  const labels = ["Đang chờ", "Đã có người nhận", "Hoàn tất"];
  return (
    <div className="flex items-center gap-1.5 mt-3">
      {labels.map((l, i) => (
        <div key={l} className="flex-1">
          <div className={cx("h-1.5 rounded-full", i <= idx ? "bg-brand-500" : "bg-line")} />
          <div className={cx("text-[10px] mt-1 font-semibold", i <= idx ? "text-brand-700" : "text-ink-3")}>{t(l)}</div>
        </div>
      ))}
    </div>
  );
}

export default function Home() {
  const t = useT();
  const nav = useNavigate();
  const profile = useApp((s) => s.profile);
  const posts = useApp((s) => s.posts);
  const txs = useApp((s) => s.txs);
  const vouchers = useApp((s) => s.vouchers);
  const stats = useStats();
  const { level, next, progress } = levelOf(stats.points);
  const nextMilestone = MILESTONES.find((m) => m.points > stats.points);
  const claimable = MILESTONES.filter((m) => m.points <= stats.points && !vouchers.some((v) => v.milestoneId === m.id));
  const mine = posts.filter((p) => p.mine && (p.status === "open" || p.status === "claimed"));
  const ch = challengeProgress(txs);
  const weeks = lastNWeeks(8);
  const active = new Set(activeWeeks(txs));
  const neighbors = [...seedNeighbors(), { name: profile.name, area: profile.area, points: stats.points, avatar: profile.avatar }].sort((a, b) => b.points - a.points);
  const rank = neighbors.findIndex((n) => n.name === profile.name) + 1;
  const tip = MATERIAL_LIST[new Date().getDate() % MATERIAL_LIST.length];

  return (
    <Screen>
      {/* Header */}
      <div className="px-5 pt-5 flex items-center gap-3">
        <div className="size-11 rounded-2xl bg-white ring-1 ring-line grid place-items-center text-[22px]">{profile.avatar}</div>
        <div className="flex-1 min-w-0">
          <div className="text-[12.5px] text-ink-3">{greeting()},</div>
          <div className="text-[18px] font-extrabold tracking-tight leading-tight">{profile.name} 👋</div>
        </div>
        <button onClick={() => nav("/u/rewards")} className="flex items-center gap-1 h-9 pl-2.5 pr-3 rounded-full bg-flame-100 text-flame-500 font-extrabold text-[13px]">
          <Flame size={16} className="fill-flame-500" /> {t("{n} tuần", { n: stats.streak })}
        </button>
      </div>

      {/* Hero: cây + cấp độ */}
      <div className="px-4 mt-4">
        <motion.button
          whileTap={{ scale: 0.99 }}
          onClick={() => nav("/u/rewards")}
          className="w-full text-left relative overflow-hidden rounded-[30px] bg-brand-700 text-white p-5 pb-4"
        >
          <div className="absolute -right-10 -bottom-16 size-56 rounded-full bg-brand-600" />
          <div className="absolute right-24 -top-12 size-28 rounded-full bg-brand-600/50" />
          <div className="relative flex items-center">
            <div className="flex-1 min-w-0">
              <div className="text-[12px] font-semibold text-white/70 uppercase tracking-wider">{t("Cấp {n} · {name}", { n: level.n, name: t(level.name) })}</div>
              <div className="flex items-baseline gap-1.5 mt-1">
                <span className="text-[36px] font-extrabold tnum tracking-tight leading-none">{num(stats.points)}</span>
                <span className="text-[13px] font-semibold text-white/80">{t("Hạt xanh")}</span>
              </div>
              {next && (
                <div className="mt-3 pr-2">
                  <Progress value={progress} color="#F5B82E" track="rgb(255 255 255 / .18)" />
                  <div className="text-[11.5px] text-white/75 mt-1.5">
                    {t("Còn {n} Hạt để lên", { n: num(next.min - stats.points) })} <b className="text-white">{t(next.name)}</b>
                  </div>
                </div>
              )}
            </div>
            <div className="-my-3 -mr-2">
              <Plant level={level.n} size={124} />
            </div>
          </div>
          {claimable.length > 0 ? (
            <div className="relative mt-3 flex items-center gap-2 rounded-2xl bg-sun-500 text-ink px-3 py-2.5 text-[12.5px] font-bold">
              <span className="text-lg">🎁</span> {t("Bạn có {n} phần quà chờ nhận!", { n: claimable.length })}
              <ChevronRight size={16} className="ml-auto" />
            </div>
          ) : (
            nextMilestone && (
              <div className="relative mt-3 flex items-center gap-2 rounded-2xl bg-white/12 px-3 py-2.5 text-[12.5px]">
                <span className="text-lg">{nextMilestone.emoji}</span>
                <span className="flex-1 min-w-0 truncate">
                  {t("Còn")} <b>{t("{n} Hạt", { n: num(nextMilestone.points - stats.points) })}</b>: {t(nextMilestone.title)}
                </span>
                <ChevronRight size={16} />
              </div>
            )
          )}
        </motion.button>
      </div>

      {/* CTA chụp ảnh */}
      <div className="px-4 mt-3">
        <button onClick={() => nav("/u/scan")} className="w-full flex items-center gap-4 rounded-[26px] bg-sun-100 p-4 text-left ring-1 ring-sun-300/60 active:scale-[0.99] transition">
          <div className="relative w-[74px] h-[60px] shrink-0">
            <MaterialIcon id="can" size={40} className="absolute left-0 top-3 -rotate-12" />
            <MaterialIcon id="pet" size={46} className="absolute left-5 top-0 rotate-6" />
            <MaterialIcon id="carton" size={38} className="absolute right-0 bottom-0" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-extrabold leading-snug">{t("Nhà bạn có bao nhiêu tiền ve chai?")}</div>
            <div className="text-[12px] text-ink-2 mt-0.5">{t("Chụp 1 tấm — AI báo giá trong vài giây")}</div>
          </div>
          <div className="size-11 rounded-2xl bg-brand-700 text-white grid place-items-center shrink-0">
            <Camera size={20} />
          </div>
        </button>
      </div>

      <BagCard />

      <div className="px-4">
        {/* Bài đăng đang hoạt động */}
        {mine.length > 0 && (
          <>
            <SectionTitle>{t("Ve chai đang chờ lấy")}</SectionTitle>
            <div className="space-y-2.5">
              {mine.map((p) => {
                const c = COLLECTORS.find((c) => c.id === p.claimedBy);
                return (
                  <button key={p.id} onClick={() => nav(`/u/posts/${p.id}`)} className="w-full text-left bg-white rounded-3xl p-3.5 ring-1 ring-line/60 shadow-[var(--shadow-card)]">
                    <div className="flex items-center gap-3">
                      <ItemsCollage items={p.items} photo={p.photo} size={52} />
                      <div className="flex-1 min-w-0">
                        <div className="text-[14px] font-bold">
                          {vnd(p.value)} · {kg(p.kg)}
                        </div>
                        <div className="text-[12px] text-ink-3 truncate">
                          {p.mode === "donate" ? t("💛 Tặng") : t("💵 Bán")} · {t(p.window)}
                        </div>
                      </div>
                      {c ? (
                        <div className="text-right">
                          <div className="text-[22px] leading-none">{c.avatar}</div>
                          <div className="text-[10.5px] font-bold text-brand-700 mt-1">{t(c.name)}</div>
                        </div>
                      ) : (
                        <span className="text-[11px] text-ink-3">{timeAgo(p.createdAt)}</span>
                      )}
                    </div>
                    <StatusSteps p={p} />
                  </button>
                );
              })}
            </div>
          </>
        )}

        {/* Thử thách tuần */}
        <SectionTitle action={<span className="text-[11.5px] font-semibold text-flame-500">{t("Kết thúc Chủ nhật")}</span>}>{t("Thử thách tuần")}</SectionTitle>
        <div className="rounded-3xl p-4 text-white relative overflow-hidden" style={{ background: `linear-gradient(135deg, ${MATERIALS[ch.challenge.material].color}, #17251E)` }}>
          <MaterialIcon id={ch.challenge.material} size={96} className="absolute -right-3 -bottom-3 opacity-90 rotate-12" />
          <div className="relative pr-20">
            <div className="inline-flex rounded-full bg-white/20 px-2.5 py-0.5 text-[11px] font-bold">{t("×{m} HẠT XANH", { m: ch.challenge.multiplier })}</div>
            <div className="text-[18px] font-extrabold mt-2">{t(ch.challenge.title)}</div>
            <div className="text-[12.5px] text-white/80">{t(ch.challenge.blurb)}</div>
            <div className="mt-3">
              <Progress value={ch.pct} color="#F5B82E" track="rgb(255 255 255 / .2)" />
              <div className="text-[12px] mt-1.5 font-semibold tnum">
                {ch.count}/{ch.challenge.target} {t(MATERIALS[ch.challenge.material].unit)}
              </div>
            </div>
          </div>
        </div>

        {/* Chuỗi tuần */}
        <SectionTitle>{t("Chuỗi tuần xanh")}</SectionTitle>
        <div className="bg-white rounded-3xl p-4 ring-1 ring-line/60 shadow-[var(--shadow-card)]">
          <div className="flex items-center gap-3">
            <div className="size-12 rounded-2xl bg-flame-100 grid place-items-center">
              <Flame size={26} className="text-flame-500 fill-flame-500" />
            </div>
            <div className="flex-1">
              <div className="text-[16px] font-extrabold">{t("{n} tuần liên tiếp", { n: stats.streak })}</div>
              <div className="text-[12px] text-ink-3">{t("Mỗi tuần trao ve chai 1 lần để giữ lửa · +15 Hạt/tuần")}</div>
            </div>
          </div>
          <div className="flex justify-between mt-4">
            {weeks.map((w, i) => {
              const on = active.has(w);
              const isNow = i === weeks.length - 1;
              return (
                <div key={w} className="flex flex-col items-center gap-1">
                  <div
                    className={cx(
                      "size-8 rounded-full grid place-items-center text-[14px]",
                      on ? "bg-flame-500 text-white" : isNow ? "border-2 border-dashed border-flame-500 text-flame-500 font-bold" : "bg-paper-2 text-ink-3",
                    )}
                  >
                    {on ? "🔥" : isNow ? "?" : ""}
                  </div>
                  <div className={cx("text-[9.5px] font-semibold", isNow ? "text-flame-500" : "text-ink-3")}>{isNow ? t("Tuần này") : t("T-{n}", { n: weeks.length - 1 - i })}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tác động */}
        <SectionTitle>{t("Tác động của bạn")}</SectionTitle>
        <div className="grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-brand-50 p-3">
            <div className="text-[19px] font-extrabold tnum">{kg(stats.kg)}</div>
            <div className="text-[11px] text-ink-2">{t("ve chai tái chế")}</div>
          </div>
          <div className="rounded-2xl bg-sky-100 p-3">
            <div className="text-[19px] font-extrabold tnum">{kg(stats.co2)}</div>
            <div className="text-[11px] text-ink-2">{t("CO₂ tránh được")}</div>
          </div>
          <div className="rounded-2xl bg-sun-100 p-3">
            <div className="text-[19px] font-extrabold tnum">{Math.round(stats.toCollectors / 1000)}k</div>
            <div className="text-[11px] text-ink-2">{t("giúp người thu gom")}</div>
          </div>
        </div>
        <div className="mt-2 bg-white rounded-3xl p-3.5 ring-1 ring-line/60 space-y-2">
          {impactEquivalents(stats.co2, stats.kg).map((e) => (
            <div key={e.label} className="flex items-center gap-2.5 text-[13px]">
              <span className="text-lg">{e.emoji}</span>
              <span className="text-ink-2">
                {t("Tương đương")} <b className="text-ink">{t(e.label, e.vars)}</b>
              </span>
            </div>
          ))}
        </div>

        {/* Xếp hạng */}
        <SectionTitle action={<button onClick={() => nav("/u/leaderboard")} className="text-[12.5px] font-semibold text-brand-700">{t("Xem tất cả")}</button>}>
          {t("Hàng xóm {area}", { area: profile.area })}
        </SectionTitle>
        <button onClick={() => nav("/u/leaderboard")} className="w-full text-left bg-white rounded-3xl p-4 ring-1 ring-line/60 shadow-[var(--shadow-card)] flex items-center gap-3">
          <div className="size-12 rounded-2xl bg-sun-100 grid place-items-center">
            <Trophy size={24} className="text-sun-600" />
          </div>
          <div className="flex-1">
            <div className="text-[15px] font-extrabold">{t("Hạng #{rank} trong khu", { rank })}</div>
            <div className="text-[12px] text-ink-3">
              {rank > 1
                ? t("Còn {n} Hạt để vượt {name}", { n: num(neighbors[rank - 2].points - stats.points + 1), name: t(neighbors[rank - 2].name) })
                : t("Bạn đang dẫn đầu khu phố!")}
            </div>
          </div>
          <div className="flex -space-x-2">
            {neighbors.slice(0, 3).map((n) => (
              <div key={n.name} className="size-8 rounded-full bg-paper ring-2 ring-white grid place-items-center text-[15px]">
                {n.avatar}
              </div>
            ))}
          </div>
        </button>

        {/* Mẹo */}
        <SectionTitle>{t("Mẹo phân loại hôm nay")}</SectionTitle>
        <div className="rounded-3xl p-4 flex gap-3" style={{ background: tip.tint }}>
          <MaterialIcon id={tip.id} size={46} />
          <div>
            <div className="text-[14px] font-bold">{t(tip.name)}</div>
            <div className="text-[12.5px] text-ink-2 mt-0.5">{t(tip.hint)}</div>
            <div className="text-[11.5px] font-bold mt-1.5" style={{ color: tip.color }}>
              {t("≈{price}/kg tại vựa", { price: vnd(tip.pricePerKg) })}
            </div>
          </div>
        </div>
      </div>
    </Screen>
  );
}
