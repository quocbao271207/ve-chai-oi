import { ChevronRight, RefreshCw, Repeat2, ShieldCheck, Sparkles, Trophy } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { Plant } from "../../components/Plant";
import { LangSwitch } from "../../components/LangSwitch";
import { Screen } from "../../components/Shell";
import { ItemsCollage, SectionTitle, StatBox, cx } from "../../components/ui";
import { levelOf } from "../../lib/gamification";
import { useApp, useStats } from "../../lib/store";
import { kg, num, timeAgo, vnd } from "../../lib/format";
import { useT } from "../../i18n";
import { useTour } from "../../components/Tour";

const TX_ICON = { pickup: "🚲", dropoff: "🏪", post: "📝", bonus: "🎉", reward: "🎁" } as const;

export function Toggle({ on, onChange }: { on: boolean; onChange: (b: boolean) => void }) {
  return (
    <button role="switch" aria-checked={on} onClick={() => onChange(!on)} className={cx("relative h-7 w-12 rounded-full transition shrink-0", on ? "bg-brand-500" : "bg-line")}>
      <span className={cx("absolute top-1 size-5 rounded-full bg-white shadow transition-all", on ? "left-6" : "left-1")} />
    </button>
  );
}

export default function Me() {
  const t = useT();
  const nav = useNavigate();
  const profile = useApp((s) => s.profile);
  const txs = useApp((s) => s.txs);
  const posts = useApp((s) => s.posts);
  const simulate = useApp((s) => s.simulate);
  const bigText = useApp((s) => s.bigText);
  const setBigText = useApp((s) => s.setBigText);
  const setSimulate = useApp((s) => s.setSimulate);
  const setRole = useApp((s) => s.setRole);
  const reset = useApp((s) => s.resetDemo);
  const toast = useApp((s) => s.toast);
  const stats = useStats();
  const { level } = levelOf(stats.points);
  const myPosts = posts.filter((p) => p.mine).sort((a, b) => b.createdAt - a.createdAt);

  return (
    <Screen>
      <div className="px-5 pt-6 flex items-center gap-4">
        <div className="relative">
          <div className="size-20 rounded-[28px] bg-white ring-1 ring-line grid place-items-center text-[42px]">{profile.avatar}</div>
          <div className="absolute -bottom-2 -right-2 rounded-xl bg-brand-700 text-white text-[10.5px] font-bold px-2 py-0.5 ring-2 ring-paper">{t("Cấp {n}", { n: level.n })}</div>
        </div>
        <div className="flex-1 min-w-0">
          <div className="text-[22px] font-extrabold tracking-tight">{profile.name}</div>
          <div className="text-[12.5px] text-ink-3">
            {t(level.name)} · {t("Khu {area}, TP. Huế", { area: profile.area })}
          </div>
        </div>
        <Plant level={level.n} size={72} />
      </div>

      <div className="px-4 mt-5 grid grid-cols-2 gap-2">
        <StatBox label={t("Hạt xanh")} value={num(stats.points)} tone="brand" />
        <StatBox label={t("Đã tái chế")} value={kg(stats.kg)} sub={t("{n} lần trao", { n: stats.completed })} tone="sky" />
        <StatBox label={t("Giá trị ve chai")} value={vnd(stats.value)} tone="sun" />
        <StatBox label={t("Tặng người thu gom")} value={t("{n} lần", { n: stats.donations })} sub={`≈ ${vnd(stats.toCollectors)}`} tone="flame" />
      </div>

      <div className="px-4">
        <SectionTitle>{t("Bài đăng của tôi")}</SectionTitle>
        <div className="bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/60">
          {myPosts.length === 0 && <div className="p-4 text-[13px] text-ink-3">{t("Chưa có bài đăng nào.")}</div>}
          {myPosts.slice(0, 5).map((p) => (
            <button key={p.id} onClick={() => nav(`/u/posts/${p.id}`)} className="w-full flex items-center gap-3 p-3 text-left">
              <ItemsCollage items={p.items} photo={p.photo} size={42} />
              <div className="flex-1 min-w-0">
                <div className="text-[13.5px] font-semibold">{vnd(p.value)} · {kg(p.kg)}</div>
                <div className="text-[11.5px] text-ink-3">{timeAgo(p.createdAt)}</div>
              </div>
              <span
                className={cx(
                  "text-[11px] font-bold rounded-full px-2 py-0.5",
                  p.status === "done" ? "bg-brand-100 text-brand-800" : p.status === "cancelled" ? "bg-paper-2 text-ink-3" : "bg-sun-100 text-ink",
                )}
              >
                {t({ open: "Đang chờ", claimed: "Đang tới", done: "Hoàn tất", cancelled: "Đã huỷ" }[p.status])}
              </span>
            </button>
          ))}
        </div>

        <SectionTitle>{t("Lịch sử Hạt xanh")}</SectionTitle>
        <div className="bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/60">
          {[...txs]
            .sort((a, b) => b.ts - a.ts)
            .slice(0, 8)
            .map((tx) => (
              <div key={tx.id} className="flex items-center gap-3 p-3">
                <div className="size-10 rounded-2xl bg-paper grid place-items-center text-[18px]">{TX_ICON[tx.type]}</div>
                <div className="flex-1 min-w-0">
                  <div className="text-[13.5px] font-semibold truncate">{t(tx.title, tx.vars)}</div>
                  <div className="text-[11.5px] text-ink-3">
                    {timeAgo(tx.ts)}
                    {tx.kg ? ` · ${kg(tx.kg)}` : ""}
                  </div>
                </div>
                <div className="text-[14px] font-extrabold text-brand-700 tnum">+{tx.points}</div>
              </div>
            ))}
        </div>

        <SectionTitle>{t("Cài đặt demo")}</SectionTitle>
        <div className="bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/60">
          <div className="flex items-center gap-3 p-3.5">
            <span className="text-[20px]">🌐</span>
            <div className="flex-1 text-[13.5px] font-semibold">{t("Ngôn ngữ")}</div>
            <LangSwitch />
          </div>
          <div className="flex items-center gap-3 p-3.5">
            <Sparkles size={20} className="text-sun-600" />
            <div className="flex-1">
              <div className="text-[13.5px] font-semibold">{t("Mô phỏng người thu gom")}</div>
              <div className="text-[11.5px] text-ink-3">{t("Tự có người nhận chuyến sau ~7 giây khi bạn đăng bài")}</div>
            </div>
            <Toggle on={simulate} onChange={setSimulate} />
          </div>
          <div className="flex items-center gap-3 p-3.5">
            <span className="w-5 text-center text-[17px] font-extrabold text-sun-600">A</span>
            <div className="flex-1">
              <div className="text-[13.5px] font-semibold">{t("Chữ to, dễ đọc")}</div>
              <div className="text-[11.5px] text-ink-3">{t("Phóng to toàn bộ giao diện cho mắt kém, đeo kính")}</div>
            </div>
            <Toggle on={bigText} onChange={setBigText} />
          </div>
          <button onClick={() => nav("/u/fund")} className="w-full flex items-center gap-3 p-3.5 text-left">
            <span className="text-[20px]">🤲</span>
            <div className="flex-1 text-[13.5px] font-semibold">{t("Quỹ Tấm lòng cho cô chú ve chai")}</div>
            <ChevronRight size={18} className="text-ink-3" />
          </button>
          <button
            onClick={() => {
              setRole("collector");
              nav("/c");
            }}
            className="w-full flex items-center gap-3 p-3.5 text-left"
          >
            <Repeat2 size={20} className="text-brand-600" />
            <div className="flex-1 text-[13.5px] font-semibold">{t("Chuyển sang vai trò Người thu gom")}</div>
            <ChevronRight size={18} className="text-ink-3" />
          </button>
          <button
            onClick={() => {
              setRole("partner");
              nav("/p");
            }}
            className="w-full flex items-center gap-3 p-3.5 text-left"
          >
            <span className="text-[20px]">🏢</span>
            <div className="flex-1 text-[13.5px] font-semibold">{t("Xem bảng điều khiển đối tác (EPR)")}</div>
            <ChevronRight size={18} className="text-ink-3" />
          </button>
          <button onClick={() => {
              useTour.getState().set(0);
              nav("/u");
            }} className="w-full flex items-center gap-3 p-3.5 text-left">
            <span className="text-[20px]">▶️</span>
            <div className="flex-1 text-[13.5px] font-semibold">{t("Demo có hướng dẫn · 2 phút")}</div>
            <ChevronRight size={18} className="text-ink-3" />
          </button>
          <button onClick={() => nav("/impact")} className="w-full flex items-center gap-3 p-3.5 text-left">
            <span className="text-[20px]">🌍</span>
            <div className="flex-1 text-[13.5px] font-semibold">{t("Tác động của Ve Chai Ơi")}</div>
            <ChevronRight size={18} className="text-ink-3" />
          </button>
          <button onClick={() => nav("/u/leaderboard")} className="w-full flex items-center gap-3 p-3.5 text-left">
            <Trophy size={20} className="text-sun-600" />
            <div className="flex-1 text-[13.5px] font-semibold">{t("Bảng xếp hạng")}</div>
            <ChevronRight size={18} className="text-ink-3" />
          </button>
          <button
            onClick={() => {
              reset();
              toast("Đã khôi phục dữ liệu demo", "↺");
            }}
            className="w-full flex items-center gap-3 p-3.5 text-left"
          >
            <RefreshCw size={20} className="text-flame-500" />
            <div className="flex-1 text-[13.5px] font-semibold">{t("Khôi phục dữ liệu demo")}</div>
          </button>
        </div>
        <div className="mt-4 flex gap-2.5 rounded-2xl bg-sky-100 p-3.5 text-[12px] text-ink-2">
          <ShieldCheck size={18} className="text-sky-600 shrink-0" />
          <span>
            {t("Ve Chai Ơi! không công khai địa chỉ, số điện thoại của bạn. Ảnh chỉ dùng để định giá và hiển thị cho người thu gom đã nhận chuyến.")}
          </span>
        </div>
      </div>
    </Screen>
  );
}
