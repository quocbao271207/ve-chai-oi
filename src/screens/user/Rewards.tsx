import { motion } from "motion/react";
import { Check, Lock, Sparkles } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plant } from "../../components/Plant";
import { Screen } from "../../components/Shell";
import { Button, Pill, Progress, Segmented, Sheet, cx } from "../../components/ui";
import { BADGES, BONUS, LEVELS, MILESTONES, badgeState, levelOf, type Milestone } from "../../lib/gamification";
import { useApp, useStats } from "../../lib/store";
import { num } from "../../lib/format";
import type { Voucher } from "../../lib/types";
import { useT } from "../../i18n";

type Tab = "road" | "badges" | "wallet";

function Ring({ pct, children, color = "#1FA06D", size = 76 }: { pct: number; children: React.ReactNode; color?: string; size?: number }) {
  const r = size / 2 - 5;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} stroke="#EFEADD" strokeWidth="6" fill="none" />
        <motion.circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth="6"
          fill="none"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          animate={{ strokeDashoffset: c * (1 - pct) }}
          transition={{ duration: 1, ease: [0.2, 0.8, 0.2, 1] }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

export default function Rewards() {
  const t = useT();
  const nav = useNavigate();
  const stats = useStats();
  const vouchers = useApp((s) => s.vouchers);
  const claim = useApp((s) => s.claimMilestone);
  const markUsed = useApp((s) => s.useVoucher);
  const toast = useApp((s) => s.toast);
  const [tab, setTab] = useState<Tab>("road");
  const [open, setOpen] = useState<Milestone | null>(null);
  const [voucher, setVoucher] = useState<Voucher | null>(null);
  const [howOpen, setHowOpen] = useState(false);
  const { level, next, progress } = levelOf(stats.points);
  const pts = stats.points;

  const stateOf = (m: Milestone) =>
    vouchers.some((v) => v.milestoneId === m.id) ? "claimed" : pts >= m.points ? "ready" : "locked";
  const nextIdx = MILESTONES.findIndex((m) => m.points > pts);

  return (
    <Screen>
      {/* Header */}
      <div className="relative bg-brand-700 text-white px-5 pt-6 pb-16 overflow-hidden">
        <div className="absolute -right-16 -top-16 size-60 rounded-full bg-brand-600" />
        <div className="relative flex items-center gap-2">
          <div className="flex-1">
            <div className="text-[13px] text-white/70 font-semibold">{t("Hạt xanh của bạn")}</div>
            <div className="text-[40px] font-extrabold tnum tracking-tight leading-tight">{num(pts)}</div>
            <div className="text-[12.5px] text-white/80">
              {t("Cấp {n} · {name}", { n: level.n, name: t(level.name) })}
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button onClick={() => setHowOpen(true)} className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-[12px] font-semibold">
                <Sparkles size={14} /> {t("Cách kiếm Hạt")}
              </button>
              <button onClick={() => nav("/u/fund")} className="inline-flex items-center gap-1.5 rounded-full bg-flame-500 px-3 py-1.5 text-[12px] font-bold">
                🤲 {t("Quỹ Tấm lòng")}
              </button>
            </div>
          </div>
          <Plant level={level.n} size={130} />
        </div>
      </div>

      <div className="relative -mt-10 px-4 z-10">
        <div className="bg-white rounded-3xl p-4 shadow-[var(--shadow-card)] ring-1 ring-line/60">
          <div className="flex justify-between text-[11px] font-bold text-ink-3 mb-2">
            {LEVELS.map((l) => (
              <div key={l.n} className={cx("flex flex-col items-center w-8", l.n <= level.n && "text-brand-700")}>
                <div className={cx("size-6 rounded-full grid place-items-center text-[10.5px]", l.n < level.n ? "bg-brand-500 text-white" : l.n === level.n ? "bg-sun-500 text-ink ring-4 ring-sun-100" : "bg-paper-2")}>
                  {l.n}
                </div>
              </div>
            ))}
          </div>
          <Progress value={(level.n - 1 + progress) / (LEVELS.length - 1)} />
          <div className="text-[12px] text-ink-2 mt-2">{next ? <>{t("Còn")} <b>{t("{n} Hạt", { n: num(next.min - pts) })}</b> {t("để lên")} <b>{t(next.name)}</b> — {t(level.blurb)}</> : t("Bạn đã đạt cấp cao nhất!")}</div>
        </div>
        <div className="mt-4">
          <Segmented<Tab>
            value={tab}
            onChange={setTab}
            options={[
              { value: "road", label: t("🎁 Mốc quà") },
              { value: "badges", label: t("🏅 Huy hiệu") },
              { value: "wallet", label: t("🎫 Ví ({n})", { n: vouchers.filter((v) => !v.usedAt).length }) },
            ]}
          />
        </div>
      </div>

      {/* Con đường quà */}
      {tab === "road" && (
        <div className="relative px-6 pt-6 pb-4">
          <div className="absolute left-1/2 -translate-x-1/2 top-6 bottom-6 w-2 rounded-full bg-paper-2" />
          <div
            className="absolute left-1/2 -translate-x-1/2 top-6 w-2 rounded-full bg-brand-500"
            style={{ height: `${Math.min(100, ((nextIdx === -1 ? MILESTONES.length : nextIdx + 0.35) / MILESTONES.length) * 100)}%` }}
          />
          <div className="relative space-y-5">
            {MILESTONES.map((m, i) => {
              const st = stateOf(m);
              const left = i % 2 === 0;
              const isNext = i === nextIdx;
              return (
                <motion.div
                  key={m.id}
                  initial={{ opacity: 0, x: left ? -20 : 20 }}
                  whileInView={{ opacity: 1, x: 0 }}
                  viewport={{ once: true }}
                  className={cx("flex items-center gap-3", left ? "flex-row" : "flex-row-reverse")}
                >
                  <button
                    onClick={() => setOpen(m)}
                    className={cx(
                      "flex-1 rounded-3xl p-3 text-left ring-1 transition active:scale-[0.98]",
                      st === "ready" ? "bg-sun-100 ring-sun-500 shadow-[0_8px_20px_-8px_rgb(217_154_11/0.6)]" : st === "claimed" ? "bg-white ring-line/60" : "bg-white/60 ring-line/60",
                    )}
                  >
                    <div className="text-[10.5px] font-bold text-ink-3 tnum">{t("{n} HẠT", { n: num(m.points) })}</div>
                    <div className={cx("text-[13px] font-bold leading-snug mt-0.5", st === "locked" && "text-ink-2")}>{t(m.title)}</div>
                    <div className="text-[11px] text-ink-3 truncate">{t(m.partner)}</div>
                    {st === "ready" && <Pill className="bg-sun-500 text-ink mt-1.5">{t("Nhận ngay")}</Pill>}
                    {st === "claimed" && <Pill className="bg-brand-100 text-brand-800 mt-1.5">{t("Đã nhận")}</Pill>}
                    {isNext && <div className="text-[10.5px] font-bold text-flame-500 mt-1.5">{t("Còn {n} Hạt", { n: num(m.points - pts) })}</div>}
                  </button>
                  <div
                    className={cx(
                      "relative size-16 rounded-full grid place-items-center text-[28px] shrink-0 ring-[5px] ring-paper",
                      st === "claimed" ? "bg-brand-500" : st === "ready" ? "bg-sun-500" : isNext ? "bg-white" : "bg-paper-2 grayscale opacity-70",
                    )}
                  >
                    {st === "ready" && <span className="absolute inset-0 rounded-full bg-sun-500/50 animate-pulse-ring" />}
                    <span className="relative">{m.emoji}</span>
                    {st === "claimed" && (
                      <span className="absolute -bottom-1 -right-1 size-6 rounded-full bg-white grid place-items-center">
                        <Check size={14} className="text-brand-600" strokeWidth={3} />
                      </span>
                    )}
                    {st === "locked" && (
                      <span className="absolute -bottom-1 -right-1 size-6 rounded-full bg-white grid place-items-center">
                        <Lock size={12} className="text-ink-3" />
                      </span>
                    )}
                  </div>
                  <div className="flex-1" />
                </motion.div>
              );
            })}
          </div>
        </div>
      )}

      {/* Huy hiệu */}
      {tab === "badges" && (
        <div className="px-4 pt-5 grid grid-cols-3 gap-2.5">
          {BADGES.map((b) => {
            const s = badgeState(b, stats);
            return (
              <button
                key={b.id}
                onClick={() => toast("{name}: {desc} ({cur}/{goal})", b.emoji, { name: t(b.name), desc: t(b.desc), cur: num(s.cur), goal: num(s.goal) })}
                className={cx("rounded-3xl p-3 flex flex-col items-center text-center ring-1", s.done ? "bg-white ring-sun-300 shadow-[var(--shadow-card)]" : "bg-white/60 ring-line/60")}
              >
                <Ring pct={s.pct} color={s.done ? "#F5B82E" : "#1FA06D"} size={68}>
                  <span className={cx("text-[28px]", !s.done && "grayscale opacity-60")}>{b.emoji}</span>
                </Ring>
                <div className="text-[12px] font-bold mt-2 leading-tight">{t(b.name)}</div>
                <div className="text-[10.5px] text-ink-3 mt-0.5 tnum">{s.done ? t("Đã đạt ✓") : `${num(s.cur)}/${num(s.goal)}`}</div>
              </button>
            );
          })}
        </div>
      )}

      {/* Ví voucher */}
      {tab === "wallet" && (
        <div className="px-4 pt-5 space-y-2.5">
          {vouchers.length === 0 && <div className="text-center text-ink-3 text-[13px] py-10">{t("Chưa có voucher nào — đạt mốc Hạt đầu tiên để nhận quà nhé!")}</div>}
          {vouchers.map((v) => {
            const m = MILESTONES.find((x) => x.id === v.milestoneId)!;
            const expired = v.expiresAt < Date.now();
            const days = Math.ceil((v.expiresAt - Date.now()) / 86400000);
            return (
              <button key={v.id} onClick={() => setVoucher(v)} className={cx("w-full flex text-left rounded-3xl overflow-hidden bg-white ring-1 ring-line/60 shadow-[var(--shadow-card)]", (!!v.usedAt || expired) && "opacity-55")}>
                <div className="w-[86px] grid place-items-center text-[34px] relative" style={{ background: `${m.color}1F` }}>
                  {m.emoji}
                  <div className="absolute -right-2 top-1/2 -translate-y-1/2 size-4 rounded-full bg-paper" />
                </div>
                <div className="flex-1 p-3.5 border-l-2 border-dashed border-line">
                  <div className="text-[11px] font-bold" style={{ color: m.color }}>
                    {t(m.partner)}
                  </div>
                  <div className="text-[14px] font-bold leading-snug">{t(m.title)}</div>
                  <div className="text-[11.5px] text-ink-3 mt-1">{v.usedAt ? t("Đã sử dụng") : expired ? t("Đã hết hạn") : t("Còn {n} ngày · {code}", { n: days, code: v.code })}</div>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Sheet: chi tiết mốc */}
      <Sheet open={!!open} onClose={() => setOpen(null)}>
        {open && (
          <div className="text-center pt-2">
            <div className="mx-auto size-24 rounded-[32px] grid place-items-center text-[52px]" style={{ background: `${open.color}1F` }}>
              {open.emoji}
            </div>
            <div className="text-[12px] font-bold mt-3" style={{ color: open.color }}>
              {t(open.partner)}
            </div>
            <div className="text-[20px] font-extrabold tracking-tight">{t(open.title)}</div>
            <div className="text-[13px] text-ink-2 mt-1">{t(open.detail)}</div>
            <div className="text-[12px] text-ink-3 mt-1">{t("Hiệu lực {n} ngày kể từ khi nhận", { n: open.validDays })}</div>
            <div className="mt-5">
              {stateOf(open) === "ready" ? (
                <Button
                  variant="sun"
                  size="lg"
                  className="w-full"
                  onClick={() => {
                    const v = claim(open.id);
                    setOpen(null);
                    if (v) {
                      setVoucher(v);
                      setTab("wallet");
                    }
                  }}
                >
                  {t("Nhận quà 🎉")}
                </Button>
              ) : stateOf(open) === "claimed" ? (
                <Button variant="secondary" size="lg" className="w-full" onClick={() => { setOpen(null); setTab("wallet"); }}>
                  {t("Xem trong ví")}
                </Button>
              ) : (
                <div>
                  <Progress value={pts / open.points} className="mb-2" />
                  <div className="text-[13px] font-semibold text-ink-2">
                    {t("Còn")} <b className="text-ink">{t("{n} Hạt", { n: num(open.points - pts) })}</b> {t("nữa · khoảng {k} lần trao ve chai", { k: Math.max(1, Math.ceil((open.points - pts) / 120)) })}
                  </div>
                </div>
              )}
            </div>
            <p className="text-[10.5px] text-ink-3 mt-3">{t("Tên đối tác là minh hoạ trong bản demo.")}</p>
          </div>
        )}
      </Sheet>

      {/* Sheet: voucher */}
      <Sheet open={!!voucher} onClose={() => setVoucher(null)} title={t("Voucher của bạn")}>
        {voucher &&
          (() => {
            const m = MILESTONES.find((x) => x.id === voucher.milestoneId)!;
            return (
              <div className="text-center">
                <div className="rounded-3xl p-4 text-white" style={{ background: `linear-gradient(135deg, ${m.color}, #17251E)` }}>
                  <div className="text-[40px]">{m.emoji}</div>
                  <div className="text-[12px] font-bold opacity-80">{t(m.partner)}</div>
                  <div className="text-[18px] font-extrabold">{t(m.title)}</div>
                </div>
                <div className="mx-auto w-fit my-4 p-3 rounded-2xl ring-1 ring-line">
                  <QRCodeSVG value={voucher.code} size={160} fgColor="#17251E" />
                </div>
                <div className="font-mono text-[18px] font-bold tracking-[0.2em]">{voucher.code}</div>
                <div className="text-[12px] text-ink-3 mt-1">{t(m.detail)}</div>
                {!voucher.usedAt ? (
                  <Button
                    variant="secondary"
                    className="w-full mt-4"
                    onClick={() => {
                      markUsed(voucher.id);
                      setVoucher(null);
                      toast("Đã đánh dấu voucher là đã dùng", "🎫");
                    }}
                  >
                    {t("Đánh dấu đã sử dụng")}
                  </Button>
                ) : (
                  <div className="mt-4 text-[13px] font-semibold text-ink-3">{t("Voucher đã được sử dụng")}</div>
                )}
              </div>
            );
          })()}
      </Sheet>

      {/* Sheet: cách kiếm hạt */}
      <Sheet open={howOpen} onClose={() => setHowOpen(false)} title={t("Cách kiếm Hạt xanh")}>
        <div className="space-y-2.5 pb-2">
          {[
            ["📸", "Trao ve chai thành công", t("Mỗi chai, lon, thùng đều có Hạt riêng — lon nhôm 3 Hạt, carton 4 Hạt, đồ điện tử 10 Hạt…")],
            ["💛", "Tặng người thu gom", t("+{n}% Hạt cho cả lượt", { n: BONUS.donate * 100 })],
            ["🚲", "Tự mang tới vựa đối tác", t("+{n}% Hạt khi check-in QR", { n: BONUS.dropoff * 100 })],
            ["🔥", "Giữ chuỗi tuần xanh", t("+{n} Hạt cho lượt đầu mỗi tuần", { n: BONUS.weekFirst })],
            ["⚡", "Thử thách tuần", t("Nhân đôi Hạt cho loại phế liệu được chọn")],
            ["📝", "Đăng bài lên bản đồ", t("+{n} Hạt", { n: BONUS.post })],
          ].map(([e, title, d]) => (
            <div key={title} className="flex gap-3 rounded-2xl bg-paper p-3">
              <span className="text-xl">{e}</span>
              <div>
                <div className="text-[13.5px] font-bold">{t(title)}</div>
                <div className="text-[12px] text-ink-2">{d}</div>
              </div>
            </div>
          ))}
          <p className="text-[11.5px] text-ink-3">{t("Hạt chỉ được cộng khi người thu gom hoặc vựa quét mã xác nhận — để không ai “chụp ảo”.")}</p>
        </div>
      </Sheet>
    </Screen>
  );
}
