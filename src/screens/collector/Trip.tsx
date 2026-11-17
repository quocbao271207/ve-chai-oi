import confetti from "canvas-confetti";
import { motion } from "motion/react";
import { Check, Navigation, ScanLine, Volume2, X } from "lucide-react";
import { useRef, useState } from "react";
import { speak } from "../../lib/voice";
import { useT } from "../../i18n";
import { Marker, Polyline } from "react-leaflet";
import { Navigate, useNavigate } from "react-router-dom";
import { Button, ItemsCollage, MaterialBadge, Pill, Progress } from "../../components/ui";
import { FitTo, VcMap, buyerPin, mePin, stopPin } from "../../components/VcMap";
import { gmapsDir, type LatLng } from "../../lib/geo";
import { MATERIALS, type MaterialId } from "../../lib/materials";
import { BUYERS, payoutAt } from "../../lib/seed";
import { useApp } from "../../lib/store";
import { collectorGain } from "../../lib/routing";
import { kg, minutes, vnd } from "../../lib/format";
import { COLLECTOR_START } from "./CollectorMap";
import { HazardAlert, hazardSpeech } from "../../components/Hazards";

export default function Trip() {
  const nav = useNavigate();
  const trip = useApp((s) => s.trip);
  const posts = useApp((s) => s.posts);
  const markStop = useApp((s) => s.markStop);
  const endTrip = useApp((s) => s.endTrip);
  const toast = useApp((s) => s.toast);
  const voiceOn = useApp((s) => s.voiceOn);
  const t = useT();
  const sayRef = useRef<() => void>(() => {});
  const [finished, setFinished] = useState<null | { gain: number; kg: number; stops: number; sold: number }>(null);

  if (finished)
    return (
      <div className="absolute inset-0 bg-brand-700 text-white flex flex-col items-center justify-center p-8 text-center">
        <motion.div initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="text-[64px]">
          🎉
        </motion.div>
        <div className="text-[24px] font-extrabold mt-2">{t("Xong chuyến rồi cô ơi!")}</div>
        <div className="text-white/75 text-[14px] mt-1">{t("Cảm ơn cô đã giúp Huế sạch hơn hôm nay.")}</div>
        <div className="grid grid-cols-3 gap-2 mt-6 w-full">
          <div className="rounded-2xl bg-white/12 p-3">
            <div className="text-[20px] font-extrabold tnum">{finished.stops}</div>
            <div className="text-[11px] text-white/70">{t("điểm đã lấy")}</div>
          </div>
          <div className="rounded-2xl bg-white/12 p-3">
            <div className="text-[20px] font-extrabold tnum">{kg(finished.kg)}</div>
            <div className="text-[11px] text-white/70">{t("ve chai")}</div>
          </div>
          <div className="rounded-2xl bg-sun-500 text-ink p-3">
            <div className="text-[20px] font-extrabold tnum">{Math.round(finished.sold / 1000)}k</div>
            <div className="text-[11px] text-ink/70">{t("bán tại vựa")}</div>
          </div>
        </div>
        <Button variant="sun" size="lg" className="w-full mt-6" onClick={() => nav("/c/earnings", { replace: true })}>
          {t("Xem thu nhập")}
        </Button>
      </div>
    );

  if (!trip) return <Navigate to="/c/route" replace />;
  const stops = trip.stops.map((s) => ({ ...s, post: posts.find((p) => p.id === s.postId)! })).filter((s) => s.post);
  const end = BUYERS.find((b) => b.id === trip.endBuyerId)!;
  const doneN = stops.filter((s) => s.done).length;
  const next = stops.find((s) => !s.done);
  const pts: LatLng[] = [COLLECTOR_START, ...stops.map((s) => s.post.exact), end.pos];
  const collected = stops.filter((s) => s.done);
  const load = collected.reduce((a, s) => a + s.post.kg, 0);
  const allItems = collected.reduce((acc, s) => {
    for (const [k, n] of Object.entries(s.post.items)) acc[k as MaterialId] = (acc[k as MaterialId] ?? 0) + (n ?? 0);
    return acc;
  }, {} as Partial<Record<MaterialId, number>>);

  const say = () => {
    if (next) {
      const names = (Object.keys(next.post.items) as MaterialId[])
        .filter((k) => next.post.items[k])
        .map((k) => `${next.post.items[k]} ${t(MATERIALS[k].unit)} ${t(MATERIALS[k].short).toLowerCase()}`)
        .join(", ");
      speak(
        t("Điểm tiếp theo: {name}, {addr}. Có {items}. Khoảng {value}.", { name: t(next.post.ownerName), addr: next.post.address, items: names, value: vnd(collectorGain(next.post)) }) +
          hazardSpeech(next.post.hazards, t),
      );
    } else speak(t("Đã lấy đủ các điểm. Mang ve chai tới {name} để bán.", { name: end.name }));
  };
  sayRef.current = say;
  const finish = () => {
    const sold = payoutAt(end, allItems).value;
    setFinished({ gain: collected.reduce((a, s) => a + collectorGain(s.post), 0), kg: load, stops: collected.length, sold });
    endTrip();
    confetti({ particleCount: 120, spread: 90, origin: { y: 0.3 }, colors: ["#F5B82E", "#ffffff", "#1FA06D"] });
  };

  return (
    <div className="absolute inset-0 flex flex-col">
      <div className="relative flex-1 min-h-0">
        <VcMap wheel center={COLLECTOR_START} zoom={15} showPilot={false}>
          <FitTo points={next ? [next.post.exact, ...(doneN ? [] : [COLLECTOR_START])] : [end.pos]} padding={80} maxZoom={16} />
          <Polyline positions={trip.geometry ?? pts} pathOptions={{ color: "#17251E", weight: 5, opacity: 0.8, lineCap: "round" }} />
          <Marker position={COLLECTOR_START} icon={mePin(t("Xuất phát"))} />
          {stops.map((s, i) => (
            <Marker key={s.postId} position={s.post.exact} icon={stopPin(i + 1, s.done ? "done" : s === next ? "next" : "todo")} />
          ))}
          <Marker position={end.pos} icon={buyerPin(true, !next)} />
        </VcMap>
        <div className="absolute top-0 inset-x-0 z-[500] p-3">
          <div className="flex items-center gap-2.5 rounded-[22px] bg-white/95 backdrop-blur shadow-[var(--shadow-card)] p-3">
            <button
              aria-label={t("Kết thúc")}
              onClick={() => {
                if (confirm(t("Kết thúc chuyến? Các điểm chưa lấy sẽ được trả lại bản đồ."))) {
                  endTrip();
                  nav("/c");
                }
              }}
              className="size-10 rounded-full bg-paper grid place-items-center"
            >
              <X size={18} />
            </button>
            <div className="flex-1">
              <div className="text-[13px] font-bold">
                {t("Điểm {i}/{n} · còn ≈{time}", { i: Math.min(doneN + 1, stops.length), n: stops.length, time: minutes(Math.max(5, trip.durationMin * (1 - doneN / stops.length))) })}
              </div>
              <Progress value={doneN / stops.length} className="mt-1.5" h={6} />
            </div>
            <div className="text-right">
              <div className="text-[11px] text-ink-3">{t("Đang chở")}</div>
              <div className="text-[13px] font-extrabold tnum">{kg(load)}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="shrink-0 bg-white rounded-t-[28px] -mt-6 relative z-[600] shadow-[var(--shadow-sheet)] p-4 pb-[max(16px,env(safe-area-inset-bottom))]">
        {next ? (
          <motion.div key={next.postId} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-1.5">
              <Pill className="bg-flame-500 text-white">{t("Điểm tiếp theo")}</Pill>
              {next.post.mode === "donate" && <Pill className="bg-flame-100 text-flame-500">💛 {t("Đồ tặng")}</Pill>}
              <button aria-label={t("Đọc to")} onClick={say} className="ml-auto h-8 px-3 rounded-full bg-paper text-[12px] font-semibold inline-flex items-center gap-1">
                <Volume2 size={15} /> {t("Đọc to")}
              </button>
            </div>
            <div className="flex items-start gap-3 mt-2.5">
              <ItemsCollage items={next.post.items} photo={next.post.photo} size={60} />
              <div className="flex-1 min-w-0">
                <div className="text-[16px] font-extrabold">{t(next.post.ownerName)}</div>
                <div className="text-[12.5px] text-ink-2">📍 {next.post.address}</div>
                <div className="text-[12px] text-ink-3">🕒 {t(next.post.window)}</div>
              </div>
              <div className="text-right">
                <div className="text-[17px] font-extrabold text-brand-700 tnum">{vnd(collectorGain(next.post))}</div>
                <div className="text-[11px] text-ink-3">{kg(next.post.kg)}</div>
              </div>
            </div>
            <div className="flex gap-1.5 mt-2.5 flex-wrap">
              {(Object.keys(next.post.items) as MaterialId[])
                .filter((k) => next.post.items[k])
                .map((id) => (
                  <span key={id} className="inline-flex items-center gap-1 rounded-full bg-paper pl-0.5 pr-2 py-0.5 text-[11.5px] font-semibold">
                    <MaterialBadge id={id} size={22} /> {t(MATERIALS[id].short)} ×{next.post.items[id]}
                  </span>
                ))}
            </div>
            {next.post.note && <div className="mt-2 text-[12px] bg-sun-100 rounded-xl px-3 py-2">📝 {t(next.post.note)}</div>}
            {next.post.hazards?.length ? (
              <div className="mt-2">
                <HazardAlert hazards={next.post.hazards} />
              </div>
            ) : null}
            <div className="flex gap-2 mt-3.5">
              <a href={gmapsDir(next.post.exact)} target="_blank" rel="noreferrer" className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white ring-1 ring-line font-semibold text-[14px]">
                <Navigation size={17} /> {t("Chỉ đường")}
              </a>
              <Button
                size="lg"
                className="flex-[1.5] h-12"
                icon={<ScanLine size={18} />}
                onClick={() => {
                  markStop(next.postId);
                  if (voiceOn) setTimeout(() => sayRef.current(), 500);
                  toast(next.post.mine ? "Đã quét mã — người dùng được cộng Hạt xanh" : "Đã lấy ve chai của {name}", "✅", { name: t(next.post.ownerName) });
                }}
              >
                {t("Quét mã & lấy xong")}
              </Button>
            </div>
          </motion.div>
        ) : (
          <div>
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-2xl bg-brand-100 grid place-items-center text-[24px]">🏪</div>
              <div className="flex-1">
                <div className="text-[16px] font-extrabold">{t("Mang tới {name}", { name: end.name })}</div>
                <div className="text-[12px] text-ink-3">
                  {end.address} · {t("mở {hours}", { hours: end.hours })}
                </div>
              </div>
              <Check className="text-brand-600" />
            </div>
            <div className="mt-3 rounded-2xl bg-paper p-3 flex justify-between text-[13px]">
              <span>{t("Ước tính vựa trả")}</span>
              <b className="tnum">{vnd(payoutAt(end, allItems).value)}</b>
            </div>
            <div className="flex gap-2 mt-3">
              <a href={gmapsDir(end.pos)} target="_blank" rel="noreferrer" className="flex-1 inline-flex h-12 items-center justify-center gap-2 rounded-2xl bg-white ring-1 ring-line font-semibold text-[14px]">
                <Navigation size={17} /> {t("Chỉ đường")}
              </a>
              <Button variant="sun" size="lg" className="flex-[1.5] h-12" onClick={finish}>
                {t("Đã bán xong")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
