import { motion } from "motion/react";
import { Check, Shuffle, Users, Volume2 } from "lucide-react";
import { Fragment, useMemo, useState } from "react";
import { CircleMarker, Marker, Polyline } from "react-leaflet";
import { Screen } from "../../components/Shell";
import { Button, Pill, TopBar, cx } from "../../components/ui";
import { FitTo, VcMap, mePin } from "../../components/VcMap";
import { useT } from "../../i18n";
import type { LatLng } from "../../lib/geo";
import { assignTeam, VEHICLES, type TeamPlan } from "../../lib/routing";
import { COLLECTORS, TEAM } from "../../lib/seed";
import { useApp } from "../../lib/store";
import { kg, km, vnd } from "../../lib/format";
import { speak } from "../../lib/voice";

/** Chế độ Tổ: tổ trưởng chia đơn cho cả tổ để không ai giành đơn, ai cũng có chuyến đáng đi. */
export default function Team() {
  const t = useT();
  const posts = useApp((s) => s.posts);
  const minKg = useApp((s) => s.minKg);
  const assign = useApp((s) => s.assignPosts);
  const toast = useApp((s) => s.toast);
  const members = COLLECTORS.filter((c) => TEAM.memberIds.includes(c.id));
  const [plans, setPlans] = useState<TeamPlan[] | null>(null);
  const [focus, setFocus] = useState<string | null>(null);

  const open = useMemo(() => posts.filter((p) => p.status === "open" && p.kg >= minKg), [posts, minKg]);
  const claimedByTeam = posts.filter((p) => p.status === "claimed" && p.claimedBy && TEAM.memberIds.includes(p.claimedBy));
  const doneToday = posts.filter((p) => p.status === "done" && p.doneAt && Date.now() - p.doneAt < 86400000);

  const run = () => {
    const res = assignTeam(open, members.map((m) => ({ id: m.id, base: m.base, vehicle: m.vehicle })));
    setPlans(res);
    setFocus(null);
  };
  const confirm = () => {
    if (!plans) return;
    assign(plans.flatMap((p) => p.posts.map((x) => ({ postId: x.id, collectorId: p.memberId }))));
    const n = plans.reduce((a, p) => a + p.posts.length, 0);
    toast("Đã giao {n} đơn cho tổ", "✅", { n });
    speak(t("Đã giao {n} đơn cho tổ", { n }));
    setPlans(null);
  };

  const pts: LatLng[] = plans ? plans.flatMap((p) => p.posts.map((x) => x.exact)) : members.map((m) => m.base);
  const totalGain = plans?.reduce((a, p) => a + p.gain, 0) ?? 0;

  return (
    <Screen>
      <TopBar title={t("Tổ của tôi")} back={false} right={<Pill className="bg-brand-100 text-brand-800">{t("Tổ trưởng")}</Pill>} />
      <div className="px-4">
        <div className="rounded-[28px] bg-brand-700 text-white p-4 relative overflow-hidden">
          <div className="absolute -right-8 -top-8 size-32 rounded-full bg-brand-600" />
          <div className="relative flex items-center gap-3">
            <div className="size-12 rounded-2xl bg-white/15 grid place-items-center">
              <Users size={24} />
            </div>
            <div className="flex-1">
              <div className="text-[17px] font-extrabold">{t(TEAM.name)}</div>
              <div className="text-[12px] text-white/75">{t("{n} thành viên · mô hình tổ hợp tác ve chai công nghệ", { n: members.length })}</div>
            </div>
          </div>
          <div className="relative grid grid-cols-3 gap-2 mt-3">
            <div className="rounded-2xl bg-white/12 p-2.5">
              <div className="text-[18px] font-extrabold tnum">{open.length}</div>
              <div className="text-[10.5px] text-white/70">{t("đơn đang chờ")}</div>
            </div>
            <div className="rounded-2xl bg-white/12 p-2.5">
              <div className="text-[18px] font-extrabold tnum">{claimedByTeam.length}</div>
              <div className="text-[10.5px] text-white/70">{t("đơn đã giao")}</div>
            </div>
            <div className="rounded-2xl bg-white/12 p-2.5">
              <div className="text-[18px] font-extrabold tnum">{doneToday.length}</div>
              <div className="text-[10.5px] text-white/70">{t("xong hôm nay")}</div>
            </div>
          </div>
        </div>

        <div className="mt-3 h-[230px] rounded-[26px] overflow-hidden ring-1 ring-line relative">
          <VcMap zoom={14} showPilot={false}>
            <FitTo points={pts.length ? pts : members.map((m) => m.base)} padding={26} />
            {members.map((m) => (
              <Marker key={m.id} position={m.base} icon={mePin(t(m.name))} />
            ))}
            {plans?.map((p) => {
              const m = members.find((x) => x.id === p.memberId)!;
              const dim = focus && focus !== p.memberId;
              return (
                <Fragment key={p.memberId}>
                  {p.posts.length > 0 && (
                    <Polyline positions={[m.base, ...p.posts.map((x) => x.exact)]} pathOptions={{ color: m.color, weight: 3, opacity: dim ? 0.15 : 0.8, dashArray: "6 6" }} />
                  )}
                  {p.posts.map((x) => (
                    <CircleMarker key={x.id} center={x.exact} radius={6} pathOptions={{ color: "#fff", weight: 2, fillColor: m.color, fillOpacity: dim ? 0.2 : 1 }} />
                  ))}
                </Fragment>
              );
            })}
          </VcMap>
        </div>

        {!plans ? (
          <Button size="lg" className="w-full mt-3" icon={<Shuffle size={18} />} onClick={run} disabled={!open.length}>
            {t("Chia {n} đơn cho cả tổ", { n: open.length })}
          </Button>
        ) : (
          <div className="mt-3 rounded-2xl bg-sun-100 p-3 text-[12.5px] flex items-center gap-2">
            <span className="text-lg">✨</span>
            <span className="flex-1">
              {t("Đã chia {n} đơn · tổng thu nhập ước tính {v}", { n: plans.reduce((a, p) => a + p.posts.length, 0), v: vnd(totalGain) })}
            </span>
          </div>
        )}

        <div className="mt-4 space-y-2">
          {members.map((m, i) => {
            const plan = plans?.find((p) => p.memberId === m.id);
            const current = claimedByTeam.filter((p) => p.claimedBy === m.id);
            return (
              <motion.button
                key={m.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.04 }}
                onClick={() => setFocus(focus === m.id ? null : m.id)}
                className={cx("w-full text-left bg-white rounded-2xl p-3 ring-1 transition", focus === m.id ? "ring-ink" : "ring-line/60")}
              >
                <div className="flex items-center gap-3">
                  <div className="size-11 rounded-2xl grid place-items-center text-[24px]" style={{ background: `${m.color}1F` }}>
                    {m.avatar}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-[14px] font-bold flex items-center gap-1.5">
                      {t(m.name)} {m.id === TEAM.leaderId && <span className="text-[10.5px] text-brand-700">· {t("Tổ trưởng")}</span>}
                    </div>
                    <div className="text-[11.5px] text-ink-3">
                      {VEHICLES[m.vehicle].emoji} {t(VEHICLES[m.vehicle].label)} · {t("khu")} {m.area} · {t("{n} đơn đang giữ", { n: current.length })}
                    </div>
                  </div>
                  {plan ? (
                    <div className="text-right">
                      <div className="text-[14px] font-extrabold tnum" style={{ color: m.color }}>
                        {vnd(plan.gain)}
                      </div>
                      <div className="text-[11px] text-ink-3">
                        {t("{n} điểm", { n: plan.posts.length })} · {kg(plan.kg)} · {km(plan.distanceM)}
                      </div>
                    </div>
                  ) : (
                    <span className="size-2.5 rounded-full bg-brand-500" title={t("Đang hoạt động")} />
                  )}
                </div>
              </motion.button>
            );
          })}
        </div>

        {plans && (
          <div className="flex gap-2 mt-4">
            <Button variant="secondary" className="flex-1" onClick={() => setPlans(null)}>
              {t("Huỷ")}
            </Button>
            <Button className="flex-[1.6]" icon={<Check size={18} />} onClick={confirm}>
              {t("Giao đơn cho tổ")}
            </Button>
          </div>
        )}

        <button
          onClick={() =>
            speak(
              t("Tổ đang có {open} đơn chờ, {claimed} đơn đã giao, {done} đơn xong hôm nay.", {
                open: open.length,
                claimed: claimedByTeam.length,
                done: doneToday.length,
              }),
            )
          }
          className="mt-4 w-full flex items-center justify-center gap-2 h-11 rounded-2xl bg-paper-2 text-[13px] font-semibold"
        >
          <Volume2 size={17} /> {t("Đọc to tình hình tổ")}
        </button>
        <p className="text-[11.5px] text-ink-3 mt-3 leading-relaxed">
          {t("Thuật toán ưu tiên đơn giá trị cao, giao cho người ở gần nhất, chia đều theo sức chở của từng phương tiện. Thành viên không có điện thoại vẫn nhận đơn qua tổ trưởng.")}
        </p>
      </div>
    </Screen>
  );
}
