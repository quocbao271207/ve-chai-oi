import { motion } from "motion/react";
import { AlertTriangle, ChevronRight, Info, Plus, RotateCcw, ShieldCheck, ShoppingBag, Truck } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { Screen } from "../../components/Shell";
import { MaterialBadge, MaterialIcon, Pill, Sheet, Stepper, TopBar, cx } from "../../components/ui";
import { computePoints, currentChallenge } from "../../lib/gamification";
import { MATERIALS, MATERIAL_LIST, unitPrice, valuate, type MaterialId } from "../../lib/materials";
import { BAG_TARGET_KG, useApp } from "../../lib/store";
import { useT } from "../../i18n";
import { ItemsCollage } from "../../components/ui";
import { HazardPicker } from "../../components/Hazards";
import { kg, vnd, vndShort } from "../../lib/format";

const SOURCE = {
  ai: { label: "AI nhận diện", cls: "bg-brand-100 text-brand-800" },
  device: { label: "AI trên máy", cls: "bg-sky-100 text-sky-600" },
  sample: { label: "Ảnh mẫu", cls: "bg-sun-100 text-ink" },
  manual: { label: "Nhập tay", cls: "bg-paper-2 text-ink-2" },
};

export default function Result() {
  const draft = useApp((s) => s.draft);
  const update = useApp((s) => s.updateDraftItems);
  const bag = useApp((s) => s.bag);
  const addToBag = useApp((s) => s.addDraftToBag);
  const toast = useApp((s) => s.toast);
  const toggleHazard = useApp((s) => s.toggleDraftHazard);
  const t = useT();
  const nav = useNavigate();
  const [addOpen, setAddOpen] = useState(false);
  const [showBoxes, setShowBoxes] = useState(true);
  const challenge = currentChallenge();

  const v = useMemo(() => valuate(draft?.items ?? {}), [draft?.items]);
  const leaving = useRef(false);
  if (!draft) return leaving.current ? null : <Navigate to="/u/scan" replace />;

  const ids = (Object.keys(draft.items) as MaterialId[]).filter((k) => (draft.items[k] ?? 0) > 0);
  const ptsDonate = computePoints(draft.items, { mode: "donate", challenge }).total;
  const ptsDrop = computePoints(draft.items, { mode: "dropoff", challenge }).total;
  const top = [...ids].sort((a, b) => unitPrice(b) * (draft.items[b] ?? 0) - unitPrice(a) * (draft.items[a] ?? 0))[0];
  // Khung lớn nhất của mỗi loại -> nơi gắn price tag.
  const leadIndex = new Map<MaterialId, number>();
  draft.detections.forEach((d, i) => {
    if (!d.box) return;
    const cur = leadIndex.get(d.material);
    const area = (b: [number, number, number, number]) => b[2] * b[3];
    if (cur === undefined || area(d.box) > area(draft.detections[cur].box!)) leadIndex.set(d.material, i);
  });
  const boxCount = draft.detections.filter((d) => d.box).length;
  const hazard = ids.filter((id) => MATERIALS[id].hazard);
  const takeback = ids.filter((id) => MATERIALS[id].takeback && !MATERIALS[id].hazard);
  const bagKg = bag ? valuate(bag.items).kg : 0;
  const small = v.kg + bagKg < BAG_TARGET_KG;

  return (
    <Screen tabs={false} className="pb-[250px]" footer={<>
        <div className="space-y-2.5">
          <button
            disabled={!ids.length}
            onClick={() => nav("/u/post")}
            className="w-full flex items-center gap-3 rounded-[22px] bg-brand-700 text-white p-3.5 pr-4 text-left shadow-[var(--shadow-float)] active:scale-[0.99] transition disabled:opacity-40"
          >
            <span className="size-11 rounded-2xl bg-white/15 grid place-items-center shrink-0">
              <Truck size={22} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-bold">{t("Đăng lên cho người thu gom")}</span>
              <span className="block text-[12px] text-white/75">{t("Cô chú ve chai tới tận nhà lấy · +{n} Hạt nếu tặng", { n: ptsDonate })}</span>
            </span>
            <ChevronRight size={20} />
          </button>
          <button
            disabled={!ids.length}
            onClick={() => nav("/u/buyers?from=draft")}
            className="w-full flex items-center gap-3 rounded-[22px] bg-white p-3.5 pr-4 text-left ring-1 ring-line shadow-[var(--shadow-card)] active:scale-[0.99] transition disabled:opacity-40"
          >
            <span className="size-11 rounded-2xl bg-sky-100 text-sky-600 grid place-items-center shrink-0">
              <ShieldCheck size={22} />
            </span>
            <span className="flex-1 min-w-0">
              <span className="block text-[15px] font-bold">{t("Tự mang tới điểm thu mua")}</span>
              <span className="block text-[12px] text-ink-3">{t("Không cần chia sẻ địa chỉ nhà · +{n} Hạt", { n: ptsDrop })}</span>
            </span>
            <ChevronRight size={20} className="text-ink-3" />
          </button>
          <button
            disabled={!ids.length}
            onClick={() => {
              leaving.current = true;
              addToBag();
              toast("Đã cất vào túi tích luỹ", "🧺");
              nav("/u", { replace: true });
            }}
            className="w-full flex items-center justify-center gap-2 h-11 rounded-2xl text-[13px] font-semibold text-ink-2 hover:bg-paper-2 disabled:opacity-40"
          >
            <ShoppingBag size={17} />
            {bag ? t("Gộp vào túi tích luỹ ({kg}) — đăng sau", { kg: kg(bagKg) }) : t("Cất vào túi tích luỹ — đủ {n}kg mới đăng", { n: BAG_TARGET_KG })}
          </button>
        </div>
      </>}>
      <TopBar
        title={t("Kết quả định giá")}
        onBack={() => nav("/u")}
        right={
          <button onClick={() => nav("/u/scan", { replace: true })} className="h-10 px-3 rounded-full bg-white ring-1 ring-line/60 shadow-[var(--shadow-card)] text-[12.5px] font-semibold flex items-center gap-1.5">
            <RotateCcw size={15} /> {t("Chụp lại")}
          </button>
        }
      />

      {/* Ảnh + price tag */}
      <div className="px-4">
        <div className="relative rounded-[28px] overflow-hidden bg-ink shadow-[var(--shadow-card)]">
          {draft.photo ? (
            <img src={draft.photo} alt={t("Ảnh ve chai")} className="w-full block" />
          ) : (
            <div className="h-48 grid place-items-center bg-paper-2">
              <ItemsCollage items={draft.items} size={140} />
            </div>
          )}
          {showBoxes &&
            draft.detections.map((d, i) => {
              if (!d.box) return null;
              const m = MATERIALS[d.material];
              // Một đống có thể có hàng chục khung: vẽ khung cho từng vật, nhưng chỉ gắn MỘT price tag
              // cho mỗi loại (trên khung lớn nhất) với tổng số lượng — ảnh không bị rối.
              const lead = leadIndex.get(d.material) === i;
              const count = draft.items[d.material] ?? 0;
              if (!count) return null;
              const [x, y, w, h] = d.box;
              const tagBelow = y < 0.12;
              const alignRight = x + w > 0.72;
              const many = boxCount > 12;
              return (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.15 + Math.min(i * (many ? 0.04 : 0.18), 1.6), type: "spring", damping: 16 }}
                  className={cx("absolute", many ? "rounded-md" : "rounded-xl", lead && "z-10")}
                  style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: `${w * 100}%`, height: `${h * 100}%`, border: `${many ? 1.5 : 2.5}px solid ${m.color}`, background: `${m.color}14` }}
                >
                  {lead && (
                    <div
                      className={cx("absolute flex items-center gap-1 rounded-full bg-white pl-0.5 pr-2 py-0.5 shadow-md whitespace-nowrap", alignRight ? "right-1" : "left-1")}
                      style={tagBelow ? { top: 4 } : { top: -14 }}
                    >
                      <span className="grid place-items-center size-5 rounded-full" style={{ background: m.tint }}>
                        <MaterialIcon id={d.material} size={15} />
                      </span>
                      <span className="text-[10.5px] font-bold text-ink">
                        {t(m.short)} ×{count}
                      </span>
                      <span className="text-[10.5px] font-extrabold" style={{ color: m.color }}>
                        {vndShort(unitPrice(d.material) * count)}
                      </span>
                    </div>
                  )}
                </motion.div>
              );
            })}
          <div className="absolute bottom-3 left-3 flex gap-1.5">
            <Pill className={cx("shadow", SOURCE[draft.source].cls)}>{t(SOURCE[draft.source].label)}</Pill>
            {draft.detections.some((d) => d.box) && (
              <button onClick={() => setShowBoxes((b) => !b)} className="rounded-full bg-black/55 text-white text-[11px] font-bold px-2.5 py-1">
                {showBoxes ? t("Ẩn nhãn") : t("Hiện nhãn")}
              </button>
            )}
          </div>
        </div>
        {draft.note && (
          <div className="mt-3 flex gap-2 text-[12.5px] text-ink-2 bg-white rounded-2xl p-3 ring-1 ring-line/60">
            <Info size={16} className="shrink-0 mt-0.5 text-brand-600" />
            <span>{t(draft.note, draft.noteVars)}</span>
          </div>
        )}
        {draft.duplicate && (
          <div className="mt-3 flex gap-2.5 text-[12.5px] bg-flame-100 rounded-2xl p-3">
            <AlertTriangle size={17} className="shrink-0 mt-0.5 text-flame-500" />
            <span>
              <b>{t("Ảnh này rất giống một ảnh bạn đã dùng gần đây.")}</b> {t("Hạt xanh chỉ được cộng khi người thu gom hoặc vựa quét mã xác nhận, nên ảnh trùng sẽ không được tính thêm.")}
            </span>
          </div>
        )}
        {hazard.length > 0 && (
          <div className="mt-3 flex gap-2.5 text-[12.5px] rounded-2xl p-3" style={{ background: MATERIALS.battery.tint }}>
            <MaterialIcon id="battery" size={28} />
            <span>
              <b>{t("Có rác nguy hại (pin cũ).")}</b> {t("Pin sẽ không được giao cho người thu gom. Hãy mang tới điểm thu hồi pin — bạn vẫn được cộng Hạt xanh.")}
            </span>
          </div>
        )}
        {takeback.length > 0 && (
          <div className="mt-3 flex gap-2.5 text-[12.5px] rounded-2xl p-3" style={{ background: MATERIALS.tetra.tint }}>
            <MaterialIcon id="tetra" size={28} />
            <span>
              <b>{t("Hộp giấy sữa không bán được cho vựa")}</b>, {t("nhưng điểm đối tác thu hồi miễn phí để tái chế — vẫn có Hạt xanh.")}
            </span>
          </div>
        )}
        {small && ids.length > 0 && (
          <div className="mt-3 flex gap-2.5 text-[12.5px] rounded-2xl p-3 bg-sun-100">
            <span className="text-lg">🧺</span>
            <span>
              {t("Đống này mới khoảng {kg}. Các tổ thu gom ưu tiên đơn từ {n}kg — bạn có thể cất vào túi tích luỹ, đủ ký app sẽ nhắc đăng.", { kg: kg(v.kg), n: BAG_TARGET_KG })}
            </span>
          </div>
        )}
      </div>

      {/* Tổng giá trị */}
      <div className="px-4 mt-4">
        <div className="rounded-[28px] bg-brand-700 text-white p-5 relative overflow-hidden">
          <div className="absolute -right-8 -top-10 size-40 rounded-full bg-brand-600/60" />
          <div className="absolute right-6 top-5 text-[42px] rotate-12 opacity-90">💰</div>
          <div className="relative">
            <div className="text-[13px] text-white/75 font-medium">{t("Đống ve chai này đáng khoảng")}</div>
            <motion.div key={v.value} initial={{ scale: 0.92, opacity: 0.6 }} animate={{ scale: 1, opacity: 1 }} className="text-[38px] font-extrabold tracking-tight tnum leading-tight">
              {vnd(v.value)}
            </motion.div>
            <div className="mt-3 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-white/12 px-3 py-2">
                <div className="text-[10.5px] text-white/65">{t("Khối lượng")}</div>
                <div className="font-bold text-[14px] tnum">≈{kg(v.kg)}</div>
              </div>
              <div className="rounded-2xl bg-white/12 px-3 py-2">
                <div className="text-[10.5px] text-white/65">{t("CO₂ tránh được")}</div>
                <div className="font-bold text-[14px] tnum">{kg(v.co2)}</div>
              </div>
              <div className="rounded-2xl bg-sun-500 text-ink px-3 py-2">
                <div className="text-[10.5px] text-ink/70">{t("Hạt xanh tới")}</div>
                <div className="font-extrabold text-[14px] tnum">+{Math.max(ptsDonate, ptsDrop)}</div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Danh sách */}
      <div className="px-4 mt-5">
        <div className="flex items-center justify-between mb-2.5">
          <div className="text-[16px] font-bold">{t("Chi tiết từng loại")}</div>
          <span className="text-[11.5px] text-ink-3">{t("Sửa số lượng nếu AI đếm chưa đúng")}</span>
        </div>
        <div className="bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/70">
          {ids.length === 0 && (
            <div className="p-5 text-center text-[13px] text-ink-3">{t("Chưa có loại phế liệu nào. Bấm “Thêm loại phế liệu” để chọn nhé.")}</div>
          )}
          {ids.map((id) => {
            const m = MATERIALS[id];
            const n = draft.items[id] ?? 0;
            return (
              <div key={id} className="flex items-center gap-3 p-3">
                <MaterialBadge id={id} />
                <div className="flex-1 min-w-0">
                  <div className="text-[14px] font-semibold truncate">{t(m.name)}</div>
                  <div className="text-[12px] text-ink-3 tnum">
                    {vndShort(unitPrice(id))}/{t(m.unit)} · <span className="font-bold" style={{ color: m.color }}>{vnd(unitPrice(id) * n)}</span>
                  </div>
                </div>
                <Stepper value={n} onChange={(x) => update({ ...draft.items, [id]: x })} />
              </div>
            );
          })}
          <button onClick={() => setAddOpen(true)} className="w-full flex items-center justify-center gap-2 p-3.5 text-[13.5px] font-semibold text-brand-700">
            <Plus size={17} /> {t("Thêm loại phế liệu")}
          </button>
        </div>

        {top && (
          <div className="mt-3 rounded-2xl p-3.5 flex gap-3" style={{ background: MATERIALS[top].tint }}>
            <MaterialIcon id={top} size={30} />
            <div className="text-[12.5px]">
              <div className="font-bold">{t("Mẹo: {name} đang có giá nhất", { name: t(MATERIALS[top].short) })}</div>
              <div className="text-ink-2 mt-0.5">{t(MATERIALS[top].hint)}</div>
            </div>
          </div>
        )}

        {ids.length > 0 && (
          <div className="mt-3">
            <HazardPicker value={draft.hazards ?? []} ai={draft.aiHazards} onToggle={toggleHazard} />
          </div>
        )}
      </div>

      <Sheet open={addOpen} onClose={() => setAddOpen(false)} title={t("Thêm loại phế liệu")}>
        <div className="grid grid-cols-2 gap-2.5 pb-2">
          {MATERIAL_LIST.map((m) => {
            const has = (draft.items[m.id] ?? 0) > 0;
            return (
              <button
                key={m.id}
                onClick={() => {
                  update({ ...draft.items, [m.id]: (draft.items[m.id] ?? 0) + 1 });
                  setAddOpen(false);
                }}
                className={cx("flex items-center gap-2.5 rounded-2xl p-2.5 text-left ring-1 transition", has ? "ring-brand-500 bg-brand-50" : "ring-line hover:ring-ink-3")}
              >
                <MaterialBadge id={m.id} size={40} />
                <span className="min-w-0">
                  <span className="block text-[13px] font-semibold leading-tight">{t(m.short)}</span>
                  <span className="block text-[11px] text-ink-3">{vndShort(m.pricePerKg)}/kg</span>
                </span>
              </button>
            );
          })}
        </div>
        <p className="text-[11px] text-ink-3 mt-2 mb-1">{t("Giá tham khảo trung bình các vựa ở Huế, cập nhật theo bảng giá đối tác.")}</p>
      </Sheet>
    </Screen>
  );
}
