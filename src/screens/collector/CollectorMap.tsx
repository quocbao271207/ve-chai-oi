import { motion } from "motion/react";
import { Clock, EyeOff, Layers, LocateFixed, Route as RouteIcon, Sparkles, Volume2 } from "lucide-react";
import { speak } from "../../lib/voice";
import { useT } from "../../i18n";
import { useEffect, useMemo, useState } from "react";
import { Circle, CircleMarker, Marker, useMap, useMapEvents } from "react-leaflet";
import { useNavigate } from "react-router-dom";
import { Button, Chip, ItemsCollage, MaterialBadge, Pill, Sheet, cx } from "../../components/ui";
import { VcMap, buyerPin, heatColor, mePin, valuePin, zoneLabel } from "../../components/VcMap";
import { haversine, type LatLng } from "../../lib/geo";
import { MATERIALS, type MaterialId } from "../../lib/materials";
import { BUYERS, ME_COLLECTOR } from "../../lib/seed";
import { useApp } from "../../lib/store";
import { collectorGain, hotspots, type Hotspot } from "../../lib/routing";
import { kg, km, timeAgo, vnd, vndShort } from "../../lib/format";
import type { Post } from "../../lib/types";
import { HazardAlert } from "../../components/Hazards";
import { hasSevere } from "../../lib/hazards";

export const COLLECTOR_START: LatLng = [16.4642, 107.5925];

type Filter = "all" | "donate" | MaterialId;

function ZoomWatcher({ onZoom }: { onZoom: (z: number) => void }) {
  useMapEvents({ zoomend: (e) => onZoom(e.target.getZoom()) });
  return null;
}

function FlyTo({ target }: { target: { c: LatLng; z: number; k: number } | null }) {
  const map = useMap();
  useEffect(() => {
    if (target) map.flyTo(target.c, target.z, { duration: 0.8 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [target?.k]);
  return null;
}

const mainMaterial = (p: Post) =>
  ((Object.keys(p.items) as MaterialId[]).sort((a, b) => MATERIALS[b].pricePerKg * (p.items[b] ?? 0) * MATERIALS[b].avgKg - MATERIALS[a].pricePerKg * (p.items[a] ?? 0) * MATERIALS[a].avgKg)[0] ?? "pet") as MaterialId;

export default function CollectorMap() {
  const nav = useNavigate();
  const posts = useApp((s) => s.posts);
  const claim = useApp((s) => s.claimPost);
  const toast = useApp((s) => s.toast);
  const trip = useApp((s) => s.trip);
  const minKg = useApp((s) => s.minKg);
  const t = useT();
  const [filter, setFilter] = useState<Filter>("all");
  const [zoom, setZoom] = useState(14);
  const [sel, setSel] = useState<Post | null>(null);
  const [fly, setFly] = useState<{ c: LatLng; z: number; k: number } | null>(null);
  const [showBuyers, setShowBuyers] = useState(true);

  const open = useMemo(
    () =>
      posts.filter((p) => {
        if (p.status !== "open") return false;
        if (p.kg < minKg) return false;
        if (filter === "all") return true;
        if (filter === "donate") return p.mode === "donate";
        return (p.items[filter] ?? 0) > 0;
      }),
    [posts, filter, minKg],
  );
  const mineClaimed = posts.filter((p) => p.status === "claimed" && p.claimedBy === ME_COLLECTOR.id);
  const zones = useMemo(() => hotspots(open), [open]);
  const total = open.reduce((a, p) => a + collectorGain(p), 0);
  const nearby = [...open].sort((a, b) => haversine(COLLECTOR_START, a.approx) - haversine(COLLECTOR_START, b.approx));
  const showPins = zoom >= 15;

  const go = (h: Hotspot, i: number) => setFly({ c: h.center, z: 16, k: Date.now() + i });

  return (
    <div className="absolute inset-0">
      <VcMap wheel center={COLLECTOR_START} zoom={14}>
        <ZoomWatcher onZoom={setZoom} />
        <FlyTo target={fly} />
        {zones.map((h, i) => (
          <Circle
            key={h.id}
            center={h.center}
            radius={h.radius}
            pathOptions={{ color: heatColor(h.heat), weight: 2, fillColor: heatColor(h.heat), fillOpacity: showPins ? 0.1 : 0.22 }}
            eventHandlers={{ click: () => go(h, i) }}
          />
        ))}
        {!showPins &&
          open.map((p) => (
            <CircleMarker key={`d-${p.id}`} center={p.approx} radius={4.5} pathOptions={{ color: "#fff", weight: 1.5, fillColor: p.mode === "donate" ? "#F06A3F" : "#17251E", fillOpacity: 0.9 }} eventHandlers={{ click: () => setSel(p) }} />
          ))}
        {!showPins &&
          zones.map((h, i) => (
            <Marker key={`l-${h.id}`} position={h.center} icon={zoneLabel(vndShort(h.gain), t("{n} điểm · {kg}", { n: h.posts.length, kg: kg(h.kg) }), h.heat)} eventHandlers={{ click: () => go(h, i) }} />
          ))}
        {showPins &&
          open.map((p) => (
            <Marker
              key={p.id}
              position={p.approx}
              icon={valuePin(vndShort(collectorGain(p)), mainMaterial(p), {
                donate: p.mode === "donate",
                selected: sel?.id === p.id,
                hazard: p.hazards?.length ? (hasSevere(p.hazards) ? "severe" : "warn") : undefined,
              })}
              eventHandlers={{ click: () => setSel(p) }}
              zIndexOffset={sel?.id === p.id ? 1000 : Math.round(collectorGain(p) / 100)}
            />
          ))}
        {mineClaimed.map((p) => (
          <Marker key={p.id} position={p.exact} icon={valuePin(t("Đã nhận"), mainMaterial(p), { selected: true })} eventHandlers={{ click: () => setSel(p) }} />
        ))}
        {showBuyers && BUYERS.map((b) => <Marker key={b.id} position={b.pos} icon={buyerPin(b.partner)} eventHandlers={{ click: () => toast("{name} · {hours}", "🏪", { name: b.name, hours: b.hours }) }} />)}
        <Marker position={COLLECTOR_START} icon={mePin(t(ME_COLLECTOR.name))} />
      </VcMap>

      {/* Header nổi */}
      <div className="absolute top-0 inset-x-0 z-[500] p-3 space-y-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-[22px] bg-white/95 backdrop-blur shadow-[var(--shadow-card)] p-2.5 pr-3">
          <div className="size-11 rounded-2xl bg-brand-100 grid place-items-center text-[24px]">{ME_COLLECTOR.avatar}</div>
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-extrabold leading-tight">{t("Chào {name} 👋", { name: t(ME_COLLECTOR.name) })}</div>
            <div className="text-[11.5px] text-ink-3">
              {t("{n} điểm đang chờ · ước tính", { n: open.length })} <b className="text-brand-700">{vnd(total)}</b>
            </div>
          </div>
          <button
            aria-label={t("Đọc to")}
            onClick={() =>
              speak(
                zones.length
                  ? t("Có {n} điểm đang chờ, khoảng {v}. Vùng nhiều nhất ở {area}, cách cô {d}.", {
                      n: open.length,
                      v: vnd(total),
                      area: zones[0].posts[0].area,
                      d: km(haversine(COLLECTOR_START, zones[0].center) * 1.3),
                    })
                  : t("Có {n} điểm đang chờ, khoảng {v}.", { n: open.length, v: vnd(total) }),
              )
            }
            className="size-10 rounded-xl grid place-items-center bg-sun-500 text-ink"
          >
            <Volume2 size={18} />
          </button>
          <button aria-label={t("Ẩn hiện vựa")}onClick={() => setShowBuyers((b) => !b)} className={cx("size-10 rounded-xl grid place-items-center", showBuyers ? "bg-brand-700 text-white" : "bg-paper text-ink-2")}>
            <Layers size={18} />
          </button>
        </div>
        <div className="pointer-events-auto flex gap-1.5 overflow-x-auto no-scrollbar -mx-3 px-3">
          <Chip active={filter === "all"} onClick={() => setFilter("all")}>
            {t("Tất cả")}
          </Chip>
          <Chip active={filter === "donate"} onClick={() => setFilter("donate")} color="#F06A3F">
            💛 {t("Đồ tặng")}
          </Chip>
          {(["can", "pet", "carton", "glass", "metal", "paper", "ewaste"] as MaterialId[]).map((id) => (
            <Chip key={id} active={filter === id} onClick={() => setFilter(id)} color={MATERIALS[id].color}>
              {t(MATERIALS[id].short)}
            </Chip>
          ))}
        </div>
      </div>

      {/* Nút nổi */}
      <div className="absolute right-3 bottom-[248px] z-[500] flex flex-col gap-2">
        <button aria-label={t("Về vị trí của tôi")}onClick={() => setFly({ c: COLLECTOR_START, z: 15, k: Date.now() })} className="size-11 rounded-2xl bg-white shadow-[var(--shadow-card)] grid place-items-center">
          <LocateFixed size={19} />
        </button>
      </div>

      {/* Bảng dưới */}
      <div className="absolute bottom-[88px] inset-x-0 z-[500]">
        {trip ? (
          <div className="px-3">
            <button onClick={() => nav("/c/trip")} className="w-full flex items-center gap-3 rounded-[22px] bg-ink text-white p-3.5 text-left shadow-lg">
              <div className="size-11 rounded-2xl bg-flame-500 grid place-items-center">
                <RouteIcon size={20} />
              </div>
              <div className="flex-1">
                <div className="text-[14.5px] font-bold">{t("Chuyến đang chạy")}</div>
                <div className="text-[12px] text-white/70">
                  {t("{done}/{total} điểm · bấm để tiếp tục", { done: trip.stops.filter((s) => s.done).length, total: trip.stops.length })}
                </div>
              </div>
            </button>
          </div>
        ) : (
          <>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar px-3 pb-2">
              {zones.slice(0, 6).map((h, i) => (
                <motion.button
                  key={h.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.05 }}
                  onClick={() => go(h, i)}
                  className="shrink-0 w-[168px] text-left rounded-[22px] bg-white p-3 shadow-[var(--shadow-card)] ring-1 ring-line/60"
                >
                  <div className="flex items-center justify-between">
                    <Pill className="text-white" style={{ background: heatColor(h.heat) }}>
                      {t("🔥 Vùng {n}", { n: i + 1 })}
                    </Pill>
                    <span className="text-[11px] text-ink-3">{km(haversine(COLLECTOR_START, h.center) * 1.3)}</span>
                  </div>
                  <div className="text-[18px] font-extrabold tnum mt-1.5">{vnd(h.gain)}</div>
                  <div className="text-[11.5px] text-ink-3">
                    {t("{n} điểm · {kg}", { n: h.posts.length, kg: kg(h.kg) })} · {h.posts[0].area}
                  </div>
                </motion.button>
              ))}
            </div>
            <div className="px-3">
              <Button size="lg" className="w-full" icon={<Sparkles size={18} />} onClick={() => nav("/c/route")}>
                {t("Gợi ý lộ trình tối ưu")}
              </Button>
            </div>
          </>
        )}
      </div>

      {/* Chi tiết điểm */}
      <Sheet open={!!sel} onClose={() => setSel(null)}>
        {sel && (
          <div className="pt-1">
            <div className="flex items-start gap-3">
              <ItemsCollage items={sel.items} photo={sel.photo} size={72} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-1.5">
                  <Pill className={sel.mode === "donate" ? "bg-flame-100 text-flame-500" : "bg-brand-100 text-brand-800"}>{sel.mode === "donate" ? t("💛 Tặng") : t("💵 Bán")}</Pill>
                  <span className="text-[11.5px] text-ink-3">{timeAgo(sel.createdAt)}</span>
                </div>
                <div className="text-[17px] font-extrabold mt-1">{t(sel.ownerName)}</div>
                <div className="text-[12px] text-ink-3">
                  {sel.area} · {km(haversine(COLLECTOR_START, sel.approx) * 1.3)} · ≈{kg(sel.kg)}
                </div>
              </div>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded-2xl bg-brand-50 p-3">
                <div className="text-[11px] text-ink-2">{t("Cô thu được ước tính")}</div>
                <div className="text-[20px] font-extrabold text-brand-700 tnum">{vnd(collectorGain(sel))}</div>
              </div>
              <div className="rounded-2xl bg-paper p-3">
                <div className="text-[11px] text-ink-2 flex items-center gap-1">
                  <Clock size={11} /> {t("Khung giờ")}
                </div>
                <div className="text-[13px] font-bold mt-0.5">{t(sel.window)}</div>
              </div>
            </div>
            <div className="mt-3 space-y-1.5">
              {(Object.keys(sel.items) as MaterialId[])
                .filter((k) => sel.items[k])
                .map((id) => (
                  <div key={id} className="flex items-center gap-2.5">
                    <MaterialBadge id={id} size={32} />
                    <span className="flex-1 text-[13px] font-semibold">{t(MATERIALS[id].name)}</span>
                    <span className="text-[13px] font-bold tnum">×{sel.items[id]}</span>
                  </div>
                ))}
            </div>
            {sel.note && <div className="mt-3 text-[12.5px] bg-paper rounded-2xl p-3">📝 {t(sel.note)}</div>}
            {sel.hazards?.length ? (
              <div className="mt-3">
                <HazardAlert hazards={sel.hazards} />
              </div>
            ) : null}
            {sel.status === "open" ? (
              <>
                <div className="mt-3 flex gap-2 text-[11.5px] text-ink-3">
                  <EyeOff size={14} className="shrink-0" /> {t("Địa chỉ chính xác sẽ hiện sau khi cô nhận chuyến.")}
                </div>
                <div className="mt-4 flex gap-2">
                  <Button
                    variant="secondary"
                    className="flex-1"
                    onClick={() => {
                      setSel(null);
                      nav("/c/route");
                    }}
                  >
                    {t("Xếp vào lộ trình")}
                  </Button>
                  <Button
                    className="flex-1"
                    onClick={() => {
                      claim(sel.id);
                      toast("Đã nhận chuyến — địa chỉ đã được mở", "✅");
                      setSel(null);
                    }}
                  >
                    {t("Nhận chuyến")}
                  </Button>
                </div>
              </>
            ) : (
              <div className="mt-3 rounded-2xl bg-sky-100 p-3 text-[12.5px]">
                📍 <b>{sel.address}</b>
                <a href={`https://www.google.com/maps/dir/?api=1&destination=${sel.exact[0]},${sel.exact[1]}`} target="_blank" rel="noreferrer" className="block mt-1 font-semibold text-sky-600">
                  {t("Mở chỉ đường →")}
                </a>
              </div>
            )}
          </div>
        )}
      </Sheet>
    </div>
  );
}

