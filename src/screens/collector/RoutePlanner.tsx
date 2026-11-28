import { motion } from "motion/react";
import { Clock, Footprints, Package, Play, Sparkles, Wallet } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Marker, Polyline } from "react-leaflet";
import { useNavigate } from "react-router-dom";
import { Screen } from "../../components/Shell";
import { Button, ItemsCollage, Segmented, TopBar, cx } from "../../components/ui";
import { FitTo, VcMap, buyerPin, mePin, stopPin } from "../../components/VcMap";
import type { LatLng } from "../../lib/geo";
import { BUYERS, ME_COLLECTOR } from "../../lib/seed";
import { useApp } from "../../lib/store";
import { VEHICLES, baselineRoute, collectorGain, fetchGeometry, planRoute } from "../../lib/routing";
import { kg, km, minutes, vnd } from "../../lib/format";
import type { Vehicle } from "../../lib/types";
import { Toggle } from "../user/Me";
import { COLLECTOR_START } from "./CollectorMap";
import { useT } from "../../i18n";

const BUDGETS = [45, 60, 90, 120, 180];

export default function RoutePlanner() {
  const nav = useNavigate();
  const posts = useApp((s) => s.posts);
  const trip = useApp((s) => s.trip);
  const startTrip = useApp((s) => s.startTrip);
  const t = useT();
  const [vehicle, setVehicle] = useState<Vehicle>(ME_COLLECTOR.vehicle);
  const [budget, setBudget] = useState(90);
  const [donateOnly, setDonateOnly] = useState(false);
  const minKg = useApp((s) => s.minKg);
  const setMinKg = useApp((s) => s.setMinKg);
  const [geom, setGeom] = useState<LatLng[] | null>(null);

  const candidates = useMemo(
    () => posts.filter((p) => (p.status === "open" || (p.status === "claimed" && p.claimedBy === ME_COLLECTOR.id)) && (!donateOnly || p.mode === "donate") && p.kg >= minKg),
    [posts, donateOnly, minKg],
  );
  const plan = useMemo(
    () => planRoute({ start: COLLECTOR_START, posts: candidates, buyers: BUYERS.filter((b) => b.partner && b.accepts.length >= 6), vehicle, budgetMin: budget }),
    [candidates, vehicle, budget],
  );
  const baseline = useMemo(
    () => baselineRoute({ start: COLLECTOR_START, posts: candidates, buyers: BUYERS.filter((b) => b.partner && b.accepts.length >= 6), vehicle, budgetMin: budget }),
    [candidates, vehicle, budget],
  );
  const hazardStops = plan?.order.filter((p) => p.hazards?.length).length ?? 0;
  const pts: LatLng[] = plan ? [COLLECTOR_START, ...plan.order.map((p) => p.exact), plan.end.pos] : [];
  const key = pts.map((p) => p.join()).join("|") + vehicle;

  useEffect(() => {
    setGeom(null);
    if (!plan) return;
    const ac = new AbortController();
    fetchGeometry(pts, vehicle, ac.signal).then((g) => !ac.signal.aborted && setGeom(g));
    return () => ac.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  if (trip)
    return (
      <Screen>
        <TopBar title={t("Lộ trình")} back={false} />
        <div className="px-4">
          <div className="rounded-3xl bg-white p-5 ring-1 ring-line/60 text-center">
            <div className="text-[40px]">🚲</div>
            <div className="text-[16px] font-bold mt-1">{t("Cô đang có một chuyến chưa xong")}</div>
            <Button className="w-full mt-4" onClick={() => nav("/c/trip")}>
              {t("Tiếp tục chuyến")}
            </Button>
          </div>
        </div>
      </Screen>
    );

  return (
    <Screen>
      <TopBar title={t("Gợi ý lộ trình")} back={false} right={<span className="text-[11.5px] font-semibold text-ink-3">{t("{n} điểm khả dụng", { n: candidates.length })}</span>} />
      <div className="px-4 space-y-3">
        <Segmented<Vehicle>
          value={vehicle}
          onChange={setVehicle}
          options={(Object.keys(VEHICLES) as Vehicle[]).map((v) => ({ value: v, label: `${VEHICLES[v].emoji} ${t(VEHICLES[v].label.split(" /")[0])}` }))}
        />
        <div className="bg-white rounded-3xl p-3.5 ring-1 ring-line/60">
          <div className="flex items-center justify-between">
            <div className="text-[13px] font-bold flex items-center gap-1.5">
              <Clock size={15} /> {t("Cô có bao nhiêu thời gian?")}
            </div>
            <div className="text-[11.5px] text-ink-3">{t("Sức chở tối đa {n}kg", { n: VEHICLES[vehicle].capKg })}</div>
          </div>
          <div className="flex gap-1.5 mt-2.5">
            {BUDGETS.map((b) => (
              <button key={b} onClick={() => setBudget(b)} className={cx("flex-1 h-9 rounded-xl text-[12.5px] font-bold transition", budget === b ? "bg-ink text-white" : "bg-paper text-ink-2")}>
                {b < 60 ? `${b}′` : `${Math.floor(b / 60)}h${b % 60 ? String(b % 60).padStart(2, "0") : ""}`}
              </button>
            ))}
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-line/60">
            <div className="text-[12.5px] font-semibold">{t("💛 Chỉ lấy đồ được tặng")}</div>
            <Toggle on={donateOnly} onChange={setDonateOnly} />
          </div>
          <div className="flex items-center justify-between mt-3 pt-3 border-t border-line/60">
            <div className="text-[12.5px] font-semibold">{t("⚖️ Bỏ qua đơn nhỏ hơn")}</div>
            <div className="flex gap-1">
              {[0, 2, 5].map((n) => (
                <button key={n} onClick={() => setMinKg(n)} className={cx("h-8 px-3 rounded-lg text-[12px] font-bold", minKg === n ? "bg-ink text-white" : "bg-paper text-ink-2")}>
                  {n === 0 ? "—" : `${n}kg`}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {plan ? (
        <>
          <div className="mx-4 mt-3 h-[260px] rounded-[28px] overflow-hidden ring-1 ring-line relative">
            <VcMap center={COLLECTOR_START} zoom={14} showPilot={false}>
              <FitTo points={pts} padding={28} maxZoom={17} />
              <Polyline positions={geom ?? pts} pathOptions={{ color: "#17251E", weight: 5, opacity: 0.85, dashArray: geom ? undefined : "8 8", lineCap: "round" }} />
              <Marker position={COLLECTOR_START} icon={mePin(t("Xuất phát"))} />
              {plan.order.map((p, i) => (
                <Marker key={p.id} position={p.exact} icon={stopPin(i + 1, i === 0 ? "next" : "todo")} />
              ))}
              <Marker position={plan.end.pos} icon={buyerPin(true, true)} />
            </VcMap>
            {!geom && <div className="absolute bottom-2 left-2 z-[500] text-[10.5px] bg-white/90 rounded-full px-2 py-0.5 font-semibold text-ink-3">{t("Đang tải đường phố…")}</div>}
          </div>

          <motion.div key={key} initial={{ opacity: 0.4 }} animate={{ opacity: 1 }} className="mx-4 mt-3 rounded-[28px] bg-brand-700 text-white p-4">
            <div className="flex items-center gap-2 text-[12px] font-semibold text-white/75">
              <Sparkles size={14} /> {t("Tối ưu cho thu nhập trong {n} phút", { n: budget })}
            </div>
            <div className="text-[32px] font-extrabold tnum tracking-tight">{vnd(plan.gain)}</div>
            <div className="grid grid-cols-4 gap-1.5 mt-2">
              {[
                { i: <Package size={14} />, v: t("{n} điểm", { n: plan.order.length }) },
                { i: <Footprints size={14} />, v: km(plan.distanceM) },
                { i: <Clock size={14} />, v: minutes(plan.durationMin) },
                { i: <Wallet size={14} />, v: kg(plan.kg) },
              ].map((x, i) => (
                <div key={i} className="rounded-xl bg-white/12 px-2 py-1.5 text-[12px] font-bold flex items-center gap-1 justify-center">
                  {x.i}
                  {x.v}
                </div>
              ))}
            </div>
            {baseline && baseline.gain < plan.gain && (
              <div className="mt-2.5 rounded-2xl bg-sun-500 text-ink px-3 py-2 text-[12px]">
                <b>{t("+{p}% thu nhập", { p: Math.round((plan.gain / Math.max(1, baseline.gain) - 1) * 100) })}</b>{" "}
                {t("so với đi nhà gần nhất trước ({v}) — cùng thời gian, cùng sức chở.", { v: vnd(baseline.gain) })}
              </div>
            )}
            {plan.skipped > 0 && <div className="text-[11.5px] text-white/70 mt-2">{t("Bỏ qua {n} điểm xa/ít giá trị để kịp giờ.", { n: plan.skipped })}</div>}
            {hazardStops > 0 && <div className="text-[11.5px] text-sun-300 mt-1">⚠️ {t("{n} điểm có cảnh báo an toàn — nhớ mang găng tay.", { n: hazardStops })}</div>}
          </motion.div>

          <div className="px-4 mt-4">
            <div className="relative pl-6">
              <div className="absolute left-[11px] top-3 bottom-3 w-0.5 bg-line" />
              <div className="relative flex items-center gap-3 py-2">
                <div className="absolute -left-6 size-6 rounded-full bg-sky-600 ring-4 ring-paper" />
                <div className="text-[13px] font-semibold text-ink-2">{t("Xuất phát từ vị trí của cô")}</div>
              </div>
              {plan.order.map((p, i) => (
                <div key={p.id} className="relative flex items-center gap-3 py-1.5">
                  <div className="absolute -left-6 size-6 rounded-full bg-ink text-white grid place-items-center text-[11px] font-bold ring-4 ring-paper">{i + 1}</div>
                  <div className="flex-1 min-w-0 flex items-center gap-3 bg-white rounded-2xl p-2.5 ring-1 ring-line/60">
                    <ItemsCollage items={p.items} photo={p.photo} size={40} />
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-bold truncate">
                        {t(p.ownerName)} {p.mode === "donate" && "💛"}
                      </div>
                      <div className="text-[11.5px] text-ink-3 truncate">
                        {p.area} · {kg(p.kg)} · {t(p.window)}
                      </div>
                    </div>
                    <div className="text-[13px] font-extrabold text-brand-700 tnum shrink-0">{vnd(collectorGain(p))}</div>
                  </div>
                </div>
              ))}
              <div className="relative flex items-center gap-3 py-2">
                <div className="absolute -left-6 size-6 rounded-full bg-brand-600 ring-4 ring-paper grid place-items-center text-[11px]">🏪</div>
                <div className="text-[13px]">
                  <b>{t("Bán tại {name}", { name: plan.end.name })}</b>
                  <div className="text-[11.5px] text-ink-3">
                    {plan.end.address} · {t("mở {hours}", { hours: plan.end.hours })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="px-4 mt-3">
            <Button
              size="lg"
              className="w-full"
              icon={<Play size={18} />}
              onClick={() => {
                startTrip({
                  id: `trip-${Date.now()}`,
                  startedAt: Date.now(),
                  vehicle,
                  stops: plan.order.map((p) => ({ postId: p.id, done: false })),
                  endBuyerId: plan.end.id,
                  distanceM: plan.distanceM,
                  durationMin: plan.durationMin,
                  value: plan.gain,
                  kg: plan.kg,
                  geometry: geom ?? undefined,
                });
                nav("/c/trip");
              }}
            >
              {t("Nhận {n} điểm & bắt đầu", { n: plan.order.length })}
            </Button>
            <p className="text-[11px] text-ink-3 text-center mt-2">
              {t("Thuật toán chọn tập điểm + thứ tự đi để thu nhập/giờ cao nhất, không vượt sức chở, rồi kết thúc ở vựa đối tác.")}
            </p>
          </div>
        </>
      ) : (
        <div className="px-4 mt-6 text-center text-ink-3 text-[13px]">{t("Không tìm được điểm phù hợp — thử tăng thời gian hoặc đổi phương tiện.")}</div>
      )}
    </Screen>
  );
}
