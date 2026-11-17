import { motion } from "motion/react";
import { BadgeCheck, Download, Leaf, Recycle, Users, Wallet } from "lucide-react";
import { useMemo, useState } from "react";
import { Circle, Tooltip } from "react-leaflet";
import { Screen } from "../../components/Shell";
import { LangSwitch } from "../../components/LangSwitch";
import { useNavigate } from "react-router-dom";
import { MaterialBadge, Progress, Segmented, cx } from "../../components/ui";
import { VcMap } from "../../components/VcMap";
import { useT } from "../../i18n";
import { MATERIALS, type MaterialId } from "../../lib/materials";
import { REGION } from "../../lib/region";
import { AREA_BOARD, BUYERS, COLLECTORS, EPR_TARGETS, rng } from "../../lib/seed";
import { statsFrom, useApp } from "../../lib/store";
import { decimal, kg, num, vnd } from "../../lib/format";

/** Tỷ trọng khối lượng các loại trong dữ liệu thí điểm (minh hoạ). */
const MIX: Partial<Record<MaterialId, number>> = { carton: 0.31, paper: 0.18, pet: 0.14, can: 0.08, glass: 0.11, hdpe: 0.06, metal: 0.09, ewaste: 0.015, tetra: 0.012, battery: 0.003 };

/** Lượng bao bì một nhãn hàng (minh hoạ) đưa ra thị trường Huế mỗi tháng, kg. */
const BRAND_MARKET: Partial<Record<MaterialId, number>> = { carton: 9000, can: 2600, pet: 5200, hdpe: 2100 };

interface Record_ {
  id: string;
  ts: number;
  area: string;
  material: MaterialId;
  kg: number;
  collector: string;
  buyer: string;
}

function makeRecords(n: number): Record_[] {
  const r = rng(2026);
  const ids = Object.keys(MIX) as MaterialId[];
  const out: Record_[] = [];
  for (let i = 0; i < n; i++) {
    let x = r(),
      material: MaterialId = "carton";
    for (const id of ids) {
      x -= MIX[id]!;
      if (x <= 0) {
        material = id;
        break;
      }
    }
    out.push({
      id: `VCO-${(48213 - i).toString(36).toUpperCase()}`,
      ts: Date.now() - Math.floor(r() * 3 * 86400000) - i * 600000,
      area: REGION.areas[Math.floor(r() * REGION.areas.length)].name,
      material,
      kg: Math.round((0.6 + r() * 6) * 10) / 10,
      collector: COLLECTORS[Math.floor(r() * COLLECTORS.length)].name,
      buyer: BUYERS.filter((b) => b.partner)[Math.floor(r() * 5)].name,
    });
  }
  return out.sort((a, b) => b.ts - a.ts);
}

export default function Partner() {
  const t = useT();
  const nav = useNavigate();
  const setRole = useApp((s) => s.setRole);
  const txs = useApp((s) => s.txs);
  const earnings = useApp((s) => s.earnings);
  const [period, setPeriod] = useState<"month" | "quarter">("month");
  const mult = period === "month" ? 1 : 3;
  const live = statsFrom(txs);
  const totalKg = (AREA_BOARD.reduce((a, b) => a + b.kg, 0) + live.kg) * mult;
  const households = AREA_BOARD.reduce((a, b) => a + b.members, 0);
  const records = useMemo(() => makeRecords(14), []);
  const avgDay = earnings.reduce((a, e) => a + e.value, 0) / Math.max(1, earnings.length);
  const co2 = Object.entries(MIX).reduce((a, [id, share]) => a + totalKg * share! * MATERIALS[id as MaterialId].co2PerKg, 0);
  const maxArea = Math.max(...AREA_BOARD.map((a) => a.kg));

  const exportCsv = () => {
    const head = "id,time,area,material,kg,collector,buyer,verification";
    const rows = records.map((r) => [r.id, new Date(r.ts).toISOString(), r.area, r.material, r.kg, r.collector, r.buyer, "QR+scale"].join(","));
    const blob = new Blob(["﻿" + [head, ...rows].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "vechai-oi-traceability.csv";
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <Screen tabs={false} className="pb-10">
      <div className="bg-ink text-white px-5 pt-6 pb-14 rounded-b-[34px]">
        <div className="flex items-center gap-2">
          <div className="flex-1 text-[12px] uppercase tracking-wider font-bold text-white/55">{t("Bảng điều khiển đối tác")}</div>
          <LangSwitch dark />
          <button onClick={() => nav("/impact")} className="h-8 px-3 rounded-full bg-sun-500 text-ink text-[12px] font-bold">🌍 {t("Tác động")}</button>
          <button onClick={() => { setRole("user"); nav("/u"); }} className="h-8 px-3 rounded-full bg-white/10 text-[12px] font-semibold">{t("Thoát")}</button>
        </div>
        <div className="text-[22px] font-extrabold tracking-tight mt-1">{t("Thí điểm {city}", { city: REGION.name })}</div>
        <div className="text-[12.5px] text-white/65 mt-0.5">{t("Dành cho UBND, dự án môi trường và nhãn hàng thực hiện EPR")}</div>
        <div className="mt-4 w-[220px]">
          <Segmented value={period} onChange={setPeriod} options={[{ value: "month", label: t("Tháng này") }, { value: "quarter", label: t("Quý này") }]} />
        </div>
      </div>

      <div className="px-4 -mt-9 grid grid-cols-2 gap-2">
        {[
          { icon: <Recycle size={18} />, label: t("Ve chai đã thu gom"), value: `${decimal(totalKg / 1000, 1)} ${t("tấn")}`, tone: "bg-white" },
          { icon: <BadgeCheck size={18} />, label: t("Giao dịch xác minh QR"), value: num(1840 * mult + live.completed), tone: "bg-white" },
          { icon: <Users size={18} />, label: t("Hộ gia đình tham gia"), value: num(households), tone: "bg-white" },
          { icon: <Leaf size={18} />, label: t("CO₂ tránh được"), value: `${decimal(co2 / 1000, 1)} ${t("tấn")}`, tone: "bg-white" },
        ].map((k, i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.05 }} className={cx("rounded-3xl p-3.5 shadow-[var(--shadow-card)] ring-1 ring-line/60", k.tone)}>
            <div className="size-8 rounded-xl bg-brand-50 text-brand-700 grid place-items-center">{k.icon}</div>
            <div className="text-[20px] font-extrabold tnum mt-2">{k.value}</div>
            <div className="text-[11.5px] text-ink-3">{k.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="px-4 mt-4">
        <div className="rounded-3xl bg-sun-100 p-4 flex items-center gap-3">
          <Wallet size={22} className="text-sun-600" />
          <div className="text-[12.5px]">
            <b>{t("Thu nhập người thu gom: ≈{v}/ngày", { v: vnd(avgDay) })}</b>
            <div className="text-ink-2">{t("Theo dõi được thu nhập giúp chứng minh tác động xã hội và hỗ trợ các cô chú vay vốn nhỏ.")}</div>
          </div>
        </div>

        {/* EPR */}
        <div className="mt-6 flex items-end justify-between">
          <h2 className="text-[16px] font-bold">{t("Đóng góp cho nghĩa vụ EPR")}</h2>
          <span className="text-[11px] text-ink-3">{t("Nhãn hàng A (minh hoạ)")}</span>
        </div>
        <div className="mt-2.5 bg-white rounded-3xl ring-1 ring-line/60 p-4 space-y-4">
          {EPR_TARGETS.map((e) => {
            const required = (BRAND_MARKET[e.material] ?? 0) * e.rate * mult;
            const collected = totalKg * (MIX[e.material] ?? 0) * 0.35; // phần được nhãn hàng A mua chứng nhận
            const pct = collected / required;
            return (
              <div key={e.material}>
                <div className="flex items-center gap-2.5">
                  <MaterialBadge id={e.material} size={34} />
                  <div className="flex-1">
                    <div className="text-[13px] font-semibold">{t(e.label)}</div>
                    <div className="text-[11px] text-ink-3">
                      {t("Tỷ lệ bắt buộc {r}% · cần {need}", { r: Math.round(e.rate * 100), need: kg(required) })}
                    </div>
                  </div>
                  <div className={cx("text-[13px] font-extrabold tnum", pct >= 1 ? "text-brand-700" : "text-ink")}>{Math.round(pct * 100)}%</div>
                </div>
                <Progress value={pct} className="mt-2" h={7} color={pct >= 1 ? "#1FA06D" : MATERIALS[e.material].color} />
              </div>
            );
          })}
          <p className="text-[11px] text-ink-3">{t("Theo NĐ 05/2025/NĐ-CP (sửa NĐ 08/2022). Cần đối chiếu văn bản đang có hiệu lực trước khi dùng số liệu.")}</p>
        </div>

        {/* Bản đồ khu */}
        <h2 className="text-[16px] font-bold mt-6">{t("Sản lượng theo khu")}</h2>
        <div className="mt-2.5 h-[240px] rounded-3xl overflow-hidden ring-1 ring-line">
          <VcMap zoom={13}>
            {AREA_BOARD.map((a) => {
              const c = REGION.areas.find((x) => x.name === a.area)?.center;
              if (!c) return null;
              return (
                <Circle key={a.area} center={c} radius={180 + (a.kg / maxArea) * 380} pathOptions={{ color: "#0E6B47", weight: 1.5, fillColor: "#1FA06D", fillOpacity: 0.15 + (a.kg / maxArea) * 0.35 }}>
                  <Tooltip direction="top" className="vc-tooltip" permanent>
                    {a.area} · {num(a.kg * mult)}kg
                  </Tooltip>
                </Circle>
              );
            })}
          </VcMap>
        </div>

        {/* Thành phần */}
        <h2 className="text-[16px] font-bold mt-6">{t("Thành phần ve chai")}</h2>
        <div className="mt-2.5 bg-white rounded-3xl ring-1 ring-line/60 p-4">
          <div className="flex h-4 rounded-full overflow-hidden">
            {(Object.keys(MIX) as MaterialId[]).map((id) => (
              <div key={id} style={{ width: `${MIX[id]! * 100}%`, background: MATERIALS[id].color }} title={t(MATERIALS[id].short)} />
            ))}
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 mt-3">
            {(Object.keys(MIX) as MaterialId[]).map((id) => (
              <div key={id} className="flex items-center gap-2 text-[12px]">
                <span className="size-2.5 rounded-full" style={{ background: MATERIALS[id].color }} />
                <span className="flex-1 text-ink-2">{t(MATERIALS[id].short)}</span>
                <b className="tnum">{kg(totalKg * MIX[id]!)}</b>
              </div>
            ))}
          </div>
        </div>

        {/* Truy xuất */}
        <div className="mt-6 flex items-end justify-between">
          <h2 className="text-[16px] font-bold">{t("Nhật ký truy xuất")}</h2>
          <button onClick={exportCsv} className="h-9 px-3 rounded-xl bg-ink text-white text-[12px] font-semibold inline-flex items-center gap-1.5">
            <Download size={14} /> CSV
          </button>
        </div>
        <div className="mt-2.5 bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/60">
          {records.map((r) => (
            <div key={r.id} className="flex items-center gap-3 p-3">
              <MaterialBadge id={r.material} size={34} />
              <div className="flex-1 min-w-0">
                <div className="text-[12.5px] font-semibold truncate">
                  {t(MATERIALS[r.material].short)} · {kg(r.kg)} · {r.area}
                </div>
                <div className="text-[11px] text-ink-3 truncate">
                  {t(r.collector)} → {r.buyer}
                </div>
              </div>
              <div className="text-right">
                <div className="text-[10.5px] font-mono text-ink-3">{r.id}</div>
                <div className="text-[10.5px] font-bold text-brand-700">QR ✓ {t("cân vựa")} ✓</div>
              </div>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-ink-3 mt-3">{t("Mỗi bản ghi gắn với mã QR quét lúc bàn giao và phiếu cân tại vựa đối tác. Số liệu trong bản demo là minh hoạ.")}</p>
      </div>
    </Screen>
  );
}
