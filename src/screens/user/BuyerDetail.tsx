import { BadgeCheck, Clock, Navigation, QrCode, ScanLine, Star } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { useState } from "react";
import { Marker } from "react-leaflet";
import { Navigate, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Screen } from "../../components/Shell";
import { Button, MaterialBadge, Pill, Sheet, TopBar, cx } from "../../components/ui";
import { VcMap, buyerPin, mePin } from "../../components/VcMap";
import { computePoints, currentChallenge } from "../../lib/gamification";
import { gmapsDir, haversine } from "../../lib/geo";
import { MATERIALS, MATERIAL_LIST } from "../../lib/materials";
import { BUYERS, isOpen, payoutAt } from "../../lib/seed";
import { useApp } from "../../lib/store";
import { km, vnd } from "../../lib/format";
import { useT } from "../../i18n";

export default function BuyerDetail() {
  const t = useT();
  const { id } = useParams();
  const [params] = useSearchParams();
  const draft = useApp((s) => s.draft);
  const home = useApp((s) => s.profile.home);
  const recordDropoff = useApp((s) => s.recordDropoff);
  const nav = useNavigate();
  const [qr, setQr] = useState(false);
  const b = BUYERS.find((x) => x.id === id);
  if (!b) return <Navigate to="/u/buyers" replace />;

  const withDraft = !!draft && params.get("from") === "draft";
  const pay = withDraft ? payoutAt(b, draft!.items) : null;
  const accepted = withDraft
    ? Object.fromEntries(Object.entries(draft!.items).filter(([k]) => b.accepts.includes(k as never)))
    : {};
  const pts = withDraft ? computePoints(accepted, { mode: "dropoff", challenge: currentChallenge() }).total : 0;
  const open = isOpen(b);
  const code = `VCO|${b.id}|${Date.now().toString(36)}|${Object.entries(accepted).map(([k, n]) => `${k}:${n}`).join(",")}`;

  return (
    <Screen tabs={false} className="pb-32" footer={<div className="flex gap-2.5">
        <a href={gmapsDir(b.pos)} target="_blank" rel="noreferrer" className="flex-1 inline-flex h-14 items-center justify-center gap-2 rounded-2xl bg-white ring-1 ring-line font-semibold text-[15px]">
          <Navigation size={18} /> {t("Chỉ đường")}
        </a>
        <Button
          size="lg"
          className="flex-[1.4]"
          icon={<QrCode size={18} />}
          disabled={!b.partner || !withDraft}
          onClick={() => setQr(true)}
        >
          {b.partner ? (withDraft ? t("Check-in tại vựa") : t("Chụp ve chai trước")) : t("Chưa là đối tác")}
        </Button>
      </div>}>
      <div className="relative h-[220px]">
        <VcMap center={b.pos} zoom={16} interactive={false} showPilot={false}>
          <Marker position={b.pos} icon={buyerPin(b.partner, true)} />
          {haversine(home, b.pos) < 2500 && <Marker position={home} icon={mePin(t("Bạn"))} />}
        </VcMap>
        <div className="absolute inset-x-0 top-0 z-[500]">
          <TopBar transparent />
        </div>
      </div>

      <div className="relative -mt-8 z-10 mx-4 rounded-[28px] bg-white p-4 ring-1 ring-line/60 shadow-[var(--shadow-card)]">
        <div className="flex items-start gap-3">
          <div className="size-14 rounded-2xl bg-brand-100 grid place-items-center text-[28px]">🏪</div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-1.5">
              <h1 className="text-[18px] font-extrabold tracking-tight">{b.name}</h1>
              {b.partner && <BadgeCheck size={18} className="text-brand-600" />}
            </div>
            <div className="text-[12.5px] text-ink-2">
              {t(b.owner)} · {b.address}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              <Pill className="bg-paper text-ink-2">
                <Star size={11} className="fill-sun-500 text-sun-500" /> {b.rating} ({b.reviews})
              </Pill>
              <Pill className={cx(open ? "bg-brand-100 text-brand-800" : "bg-flame-100 text-flame-500")}>
                <Clock size={11} /> {open ? t("Đang mở") : t("Đã đóng")} · {t(b.hours)}
              </Pill>
              <Pill className="bg-sky-100 text-sky-600">{km(haversine(home, b.pos) * 1.3)}</Pill>
            </div>
          </div>
        </div>
        {b.note && <p className="text-[12.5px] text-ink-2 mt-3 bg-paper rounded-2xl p-3">💬 {t(b.note)}</p>}
      </div>

      {pay && (
        <div className="mx-4 mt-3 rounded-[28px] bg-brand-700 text-white p-4">
          <div className="text-[12.5px] text-white/75">{t("Vựa này trả cho đống ve chai của bạn khoảng")}</div>
          <div className="text-[30px] font-extrabold tnum tracking-tight">{vnd(pay.value)}</div>
          <div className="text-[12.5px] mt-1">
            + <b className="text-sun-300">{t("{n} Hạt xanh", { n: b.partner ? pts : 0 })}</b> {b.partner ? t("khi check-in QR") : t("(chỉ áp dụng ở vựa đối tác)")}
          </div>
          {pay.rejected.length > 0 && (
            <div className="mt-2 text-[12px] bg-white/12 rounded-xl px-3 py-2">
              {t("⚠️ Vựa không nhận: {list}", { list: pay.rejected.map((r) => t(MATERIALS[r].short)).join(", ") })}
            </div>
          )}
        </div>
      )}

      <div className="px-4 mt-6">
        <div className="flex items-end justify-between mb-2.5">
          <h2 className="text-[16px] font-bold">{t("Bảng giá hôm nay")}</h2>
          <span className="text-[11px] text-ink-3">{t("đ/kg · cập nhật 7:00 sáng")}</span>
        </div>
        <div className="bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/70">
          {MATERIAL_LIST.map((m) => {
            const p = b.prices[m.id];
            const diff = p ? (p - m.pricePerKg) / m.pricePerKg : 0;
            return (
              <div key={m.id} className={cx("flex items-center gap-3 px-3 py-2.5", !p && "opacity-45")}>
                <MaterialBadge id={m.id} size={36} />
                <div className="flex-1 text-[13.5px] font-semibold">{t(m.name)}</div>
                {p ? (
                  <div className="text-right">
                    <div className="text-[14px] font-bold tnum">{vnd(p)}</div>
                    {Math.abs(diff) >= 0.03 && (
                      <div className={cx("text-[10.5px] font-bold", diff > 0 ? "text-brand-600" : "text-flame-500")}>
                        {diff > 0 ? "▲" : "▼"} {t("{n}% so với TB", { n: Math.round(Math.abs(diff) * 100) })}
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="text-[12px] text-ink-3">{t("Không nhận")}</div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      <Sheet open={qr} onClose={() => setQr(false)} title={t("Mã check-in tại vựa")}>
        <p className="text-[13px] text-ink-2">{t("Đưa mã này cho {owner} quét khi cân ve chai. Hạt xanh sẽ được cộng ngay sau khi vựa xác nhận.", { owner: t(b.owner) })}</p>
        <div className="my-4 mx-auto w-fit rounded-3xl bg-white p-4 ring-1 ring-line shadow-[var(--shadow-card)]">
          <QRCodeSVG value={code} size={190} fgColor="#17251E" level="M" />
        </div>
        <div className="text-center text-[12px] text-ink-3 mb-4">{t("Mã chỉ dùng 1 lần · hết hạn sau 30 phút")}</div>
        <Button
          size="lg"
          variant="sun"
          className="w-full"
          icon={<ScanLine size={18} />}
          onClick={() => {
            setQr(false);
            recordDropoff(b.name, accepted);
            nav("/u", { replace: true });
          }}
        >
          {t("Mô phỏng: vựa đã quét mã")}
        </Button>
        <p className="text-[11px] text-ink-3 text-center mt-2">{t("Nút mô phỏng chỉ có trong bản demo.")}</p>
      </Sheet>
    </Screen>
  );
}
