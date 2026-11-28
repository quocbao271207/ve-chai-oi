import { motion } from "motion/react";
import { HandHeart, ShieldCheck } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Screen } from "../../components/Shell";
import { Button, Progress, Sheet, TopBar, cx } from "../../components/ui";
import { useT } from "../../i18n";
import { FUND_ITEMS, FUND_LOG, VND_PER_HAT, itemProgress, type FundItem } from "../../lib/fund";
import { useApp, useStats } from "../../lib/store";
import { num, vnd } from "../../lib/format";

const AMOUNTS = [50, 100, 200, 500];

/** Quỹ Tấm lòng — Hạt xanh thành găng tay, áo mưa, khám sức khoẻ cho cô chú ve chai. */
export default function Fund() {
  const t = useT();
  const nav = useNavigate();
  const stats = useStats();
  const fund = useApp((s) => s.fund);
  const donate = useApp((s) => s.donateToFund);
  const toast = useApp((s) => s.toast);
  const [pick, setPick] = useState<FundItem | null>(null);
  const [amount, setAmount] = useState(100);

  const given = Object.values(fund).reduce((a, b) => a + b, 0);
  const available = Math.max(0, stats.points - given);
  const communityTotal = FUND_ITEMS.reduce((a, it) => a + it.communityHat, 0) + given;

  return (
    <Screen tabs={false} className="pb-10">
      <TopBar title={t("Quỹ Tấm lòng")} onBack={() => (history.length > 1 ? nav(-1) : nav("/u/rewards"))} />
      <div className="px-4">
        <div className="rounded-[28px] bg-flame-500 text-white p-5 relative overflow-hidden">
          <div className="absolute -right-6 -top-6 text-[110px] opacity-20 leading-none">🤲</div>
          <div className="relative">
            <div className="text-[12px] font-bold uppercase tracking-wider text-white/75">{t("Cho cô chú ve chai Huế")}</div>
            <div className="text-[21px] font-extrabold leading-tight mt-1">{t("Hạt xanh của bạn thành găng tay, áo mưa, khám sức khoẻ")}</div>
            <p className="text-[12.5px] text-white/85 mt-2">
              {t("Nhãn hàng tài trợ quy đổi mỗi Hạt bạn góp thành {v} đồ bảo hộ. Góp quỹ không làm tụt cây hay mốc quà của bạn.", { v: vnd(VND_PER_HAT) })}
            </p>
            <div className="grid grid-cols-2 gap-2 mt-4">
              <div className="rounded-2xl bg-white/15 p-3">
                <div className="text-[20px] font-extrabold tnum">{num(available)}</div>
                <div className="text-[11px] text-white/80">{t("Hạt bạn có thể góp")}</div>
              </div>
              <div className="rounded-2xl bg-white/15 p-3">
                <div className="text-[20px] font-extrabold tnum">{num(given)}</div>
                <div className="text-[11px] text-white/80">{t("Hạt bạn đã góp")}</div>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-3 text-[12px] text-ink-3 flex items-center gap-1.5">
          <HandHeart size={14} /> {t("Cộng đồng Huế đã góp {n} Hạt ≈ {v}", { n: num(communityTotal), v: vnd(communityTotal * VND_PER_HAT) })}
        </div>

        <h2 className="text-[16px] font-bold mt-5">{t("Đợt này cần gì")}</h2>
        <div className="mt-2.5 space-y-2.5">
          {FUND_ITEMS.map((it, i) => {
            const mine = fund[it.id] ?? 0;
            const p = itemProgress(it, mine);
            return (
              <motion.div key={it.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className="bg-white rounded-3xl ring-1 ring-line/60 p-3.5">
                <div className="flex items-start gap-3">
                  <div className="size-12 rounded-2xl bg-flame-100 grid place-items-center text-[26px] shrink-0">{it.emoji}</div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-baseline justify-between gap-2">
                      <div className="text-[14.5px] font-bold">{t(it.name)}</div>
                      <div className="text-[11.5px] text-ink-3 shrink-0 tnum">{t("{n} Hạt/suất", { n: num(it.costHat) })}</div>
                    </div>
                    <div className="text-[12px] text-ink-2 mt-0.5">{t(it.why)}</div>
                  </div>
                </div>
                <Progress value={p.pct} className="mt-3" h={7} color="#F06A3F" track="#FCE3DA" />
                <div className="flex items-center justify-between mt-2">
                  <div className="text-[12px] text-ink-2 tnum">
                    {t("{done}/{goal} suất", { done: p.done, goal: it.goal })}
                    {mine > 0 && <span className="text-flame-500 font-bold"> · {t("bạn góp {n} Hạt", { n: num(mine) })}</span>}
                  </div>
                  <button
                    onClick={() => {
                      setPick(it);
                      setAmount(Math.min(100, available) || 50);
                    }}
                    disabled={available <= 0}
                    className="h-9 px-3.5 rounded-xl bg-flame-500 text-white text-[12.5px] font-bold disabled:opacity-40"
                  >
                    {t("Góp Hạt")}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </div>

        <h2 className="text-[16px] font-bold mt-6">{t("Đã trao tận tay")}</h2>
        <div className="mt-2.5 bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/60">
          {FUND_LOG.map((l) => (
            <div key={l.date + l.text} className="flex items-center gap-3 p-3">
              <div className="text-[11px] font-bold text-ink-3 w-10 shrink-0">{l.date}</div>
              <div className="flex-1 min-w-0">
                <div className="text-[13px] font-semibold">{t(l.text)}</div>
                <div className="text-[11.5px] text-ink-3">{t(l.who)}</div>
              </div>
              <ShieldCheck size={16} className="text-brand-600 shrink-0" />
            </div>
          ))}
        </div>
        <p className="text-[11px] text-ink-3 mt-3">
          {t("Quỹ do đối tác có pháp nhân (Hội Phụ nữ phường / dự án môi trường) quản lý; mọi lần trao đều có ảnh và chữ ký nhận. Số liệu trong bản demo là minh hoạ.")}
        </p>
      </div>

      <Sheet open={!!pick} onClose={() => setPick(null)} title={pick ? `${pick.emoji} ${t(pick.name)}` : ""}>
        {pick && (
          <div className="pb-2">
            <div className="text-[12.5px] text-ink-2">{t("Chọn số Hạt muốn góp (bạn có {n} Hạt)", { n: num(available) })}</div>
            <div className="grid grid-cols-4 gap-2 mt-3">
              {AMOUNTS.map((a) => (
                <button
                  key={a}
                  disabled={a > available}
                  onClick={() => setAmount(a)}
                  className={cx("h-11 rounded-xl text-[14px] font-bold ring-1 transition disabled:opacity-30", amount === a ? "bg-flame-500 text-white ring-flame-500" : "bg-white ring-line")}
                >
                  {a}
                </button>
              ))}
            </div>
            <div className="mt-3 rounded-2xl bg-flame-100 p-3 text-[12.5px]">
              {t("{n} Hạt ≈ {v} đồ bảo hộ, tương đương {k}% một suất {item}.", {
                n: amount,
                v: vnd(amount * VND_PER_HAT),
                k: Math.min(100, Math.round((amount / pick.costHat) * 100)),
                item: t(pick.name).toLowerCase(),
              })}
            </div>
            <Button
              size="lg"
              className="w-full mt-4"
              disabled={amount > available}
              onClick={() => {
                if (donate(pick.id, amount)) toast("Cảm ơn bạn! Đã góp {n} Hạt vào Quỹ Tấm lòng", "🤲", { n: amount });
                setPick(null);
              }}
            >
              {t("Góp {n} Hạt", { n: amount })}
            </Button>
          </div>
        )}
      </Sheet>
    </Screen>
  );
}
