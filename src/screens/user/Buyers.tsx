import { motion } from "motion/react";
import { BadgeCheck, ChevronRight, Clock, MapPin, ShieldCheck, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { Marker } from "react-leaflet";
import { useNavigate, useSearchParams } from "react-router-dom";
import { Screen } from "../../components/Shell";
import { Chip, ItemsCollage, MaterialIcon, Pill, cx } from "../../components/ui";
import { FitTo, VcMap, buyerPin, mePin } from "../../components/VcMap";
import { haversine } from "../../lib/geo";
import { valuate } from "../../lib/materials";
import { BUYERS, isOpen, payoutAt } from "../../lib/seed";
import { useApp } from "../../lib/store";
import { km, vnd } from "../../lib/format";
import { useT } from "../../i18n";

type Sort = "near" | "price" | "open";

export default function Buyers() {
  const t = useT();
  const [params] = useSearchParams();
  const draft = useApp((s) => s.draft);
  const home = useApp((s) => s.profile.home);
  const nav = useNavigate();
  const withDraft = !!draft && params.get("from") === "draft";
  const [sort, setSort] = useState<Sort>(withDraft ? "price" : "near");
  const [selected, setSelected] = useState<string | null>(null);

  const rows = useMemo(() => {
    const r = BUYERS.map((b) => ({
      b,
      dist: haversine(home, b.pos) * 1.3,
      open: isOpen(b),
      pay: withDraft ? payoutAt(b, draft!.items) : null,
    }));
    if (sort === "near") r.sort((a, b) => a.dist - b.dist);
    if (sort === "price") r.sort((a, b) => (b.pay?.value ?? 0) - (a.pay?.value ?? 0) || a.dist - b.dist);
    if (sort === "open") r.sort((a, b) => Number(b.open) - Number(a.open) || a.dist - b.dist);
    return r;
  }, [home, sort, withDraft, draft]);

  const bestPay = withDraft ? Math.max(...rows.map((r) => r.pay?.value ?? 0), 0) : 0;
  const v = withDraft ? valuate(draft!.items) : null;

  return (
    <Screen>
      {/* Bản đồ */}
      <div className="relative h-[300px]">
        <VcMap center={home} zoom={14}>
          <FitTo points={[home, ...BUYERS.map((b) => b.pos)]} padding={36} />
          <Marker position={home} icon={mePin(t("Bạn"))} />
          {BUYERS.map((b) => (
            <Marker
              key={b.id}
              position={b.pos}
              icon={buyerPin(b.partner, selected === b.id)}
              eventHandlers={{ click: () => setSelected(b.id) }}
            />
          ))}
        </VcMap>
        <div className="absolute top-0 inset-x-0 z-[500] p-4 pointer-events-none">
          <div className="pointer-events-auto flex items-center gap-2">
            {withDraft && (
              <button onClick={() => nav(-1)} className="size-10 rounded-full bg-white shadow-[var(--shadow-card)] grid place-items-center text-[18px]">
                ‹
              </button>
            )}
            <div className="flex-1 rounded-2xl bg-white/95 backdrop-blur shadow-[var(--shadow-card)] px-4 py-2.5">
              <div className="text-[15px] font-bold leading-tight">{t("Điểm thu mua gần bạn")}</div>
              <div className="text-[11.5px] text-ink-3">{t("{n} vựa ve chai · {p} đối tác Ve Chai Ơi", { n: BUYERS.length, p: BUYERS.filter((b) => b.partner).length })}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="relative -mt-6 z-10 rounded-t-[28px] bg-paper px-4 pt-4">
        {withDraft && v && (
          <div className="rounded-3xl bg-white ring-1 ring-line/60 p-3.5 flex items-center gap-3 shadow-[var(--shadow-card)]">
            <ItemsCollage items={draft!.items} photo={draft!.thumb} size={52} />
            <div className="flex-1 min-w-0">
              <div className="text-[12px] text-ink-3">{t("Mang tới đâu được giá nhất?")}</div>
              <div className="text-[15px] font-bold">
                {t("Cao nhất")} <span className="text-brand-700">{vnd(bestPay)}</span>
              </div>
            </div>
          </div>
        )}
        {withDraft && (
          <div className="mt-3 flex gap-2.5 rounded-2xl bg-sky-100 p-3 text-[12px] text-ink-2">
            <ShieldCheck size={17} className="text-sky-600 shrink-0" />
            <span>
              <b className="text-ink">{t("Không cần chia sẻ địa chỉ nhà.")}</b> {t("Khoảng cách được tính ngay trên máy bạn; bạn chỉ check-in bằng mã QR tại vựa.")}
            </span>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto no-scrollbar mt-4 -mx-4 px-4">
          {withDraft && (
            <Chip active={sort === "price"} onClick={() => setSort("price")}>
              {t("💰 Giá tốt nhất")}
            </Chip>
          )}
          <Chip active={sort === "near"} onClick={() => setSort("near")}>
            {t("📍 Gần nhất")}
          </Chip>
          <Chip active={sort === "open"} onClick={() => setSort("open")}>
            {t("🕒 Đang mở cửa")}
          </Chip>
        </div>

        <div className="mt-3 space-y-2.5 pb-4">
          {rows.map(({ b, dist, open, pay }, i) => (
            <motion.button
              key={b.id}
              layout
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.03 }}
              onClick={() => nav(`/u/buyers/${b.id}${withDraft ? "?from=draft" : ""}`)}
              onMouseEnter={() => setSelected(b.id)}
              className={cx(
                "w-full text-left bg-white rounded-3xl p-3.5 ring-1 shadow-[var(--shadow-card)] transition",
                selected === b.id ? "ring-ink" : "ring-line/60",
              )}
            >
              <div className="flex items-start gap-3">
                <div className={cx("size-12 rounded-2xl grid place-items-center text-[22px] shrink-0", b.partner ? "bg-brand-100" : "bg-paper-2")}>🏪</div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <div className="text-[14.5px] font-bold truncate">{b.name}</div>
                    {b.partner && <BadgeCheck size={16} className="text-brand-600 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2.5 text-[11.5px] text-ink-3 mt-0.5">
                    <span className="flex items-center gap-0.5">
                      <MapPin size={12} />
                      {km(dist)}
                    </span>
                    <span className="flex items-center gap-0.5">
                      <Star size={12} className="fill-sun-500 text-sun-500" />
                      {b.rating}
                    </span>
                    <span className={cx("flex items-center gap-0.5 font-semibold", open ? "text-brand-600" : "text-flame-500")}>
                      <Clock size={12} />
                      {open ? t("Đang mở") : t("Đã đóng")}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 mt-2">
                    {b.accepts.slice(0, 7).map((id) => (
                      <MaterialIcon key={id} id={id} size={18} />
                    ))}
                  </div>
                </div>
                <div className="text-right shrink-0">
                  {pay ? (
                    <>
                      <div className={cx("text-[15px] font-extrabold tnum", pay.value === bestPay ? "text-brand-700" : "text-ink")}>{vnd(pay.value)}</div>
                      {pay.value === bestPay && <Pill className="bg-sun-500 text-ink mt-1">{t("Giá tốt nhất")}</Pill>}
                      {pay.rejected.length > 0 && <div className="text-[10.5px] text-flame-500 mt-1">{t("Không nhận {n} loại", { n: pay.rejected.length })}</div>}
                    </>
                  ) : (
                    <ChevronRight size={18} className="text-ink-3 mt-3" />
                  )}
                </div>
              </div>
              {b.partner && (
                <div className="mt-2.5 text-[11px] font-semibold text-brand-700 bg-brand-50 rounded-xl px-2.5 py-1.5">
                  {t("✓ Đối tác · Check-in QR nhận thêm 30% Hạt xanh")}
                </div>
              )}
            </motion.button>
          ))}
        </div>
      </div>
    </Screen>
  );
}
