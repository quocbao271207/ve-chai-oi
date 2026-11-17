import L from "leaflet";
import { EyeOff, HandHeart, LocateFixed, Wallet } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Circle, Marker, useMap } from "react-leaflet";
import { Navigate, useNavigate } from "react-router-dom";
import { Screen } from "../../components/Shell";
import { Button, Chip, ItemsCollage, TopBar, cx } from "../../components/ui";
import { VcMap } from "../../components/VcMap";
import { computePoints, currentChallenge } from "../../lib/gamification";
import { fuzz, type LatLng } from "../../lib/geo";
import { valuate } from "../../lib/materials";
import { REGION } from "../../lib/region";
import { useApp } from "../../lib/store";
import { kg, vnd } from "../../lib/format";
import type { PostMode } from "../../lib/types";
import { useT } from "../../i18n";

const WINDOWS = ["Trong 1 giờ tới", "Sáng mai 7:00 – 11:00", "Chiều nay 14:00 – 17:00", "Tối nay 18:00 – 20:00", "Cả ngày hôm nay"];

const homeIcon = L.divIcon({
  className: "vc-pin",
  iconSize: [0, 0],
  html: `<div style="transform:translate(-50%,-100%);display:flex;flex-direction:column;align-items:center">
    <div style="width:40px;height:40px;border-radius:14px;background:#F5B82E;display:grid;place-items:center;box-shadow:0 0 0 3px #fff,0 8px 16px -4px rgba(0,0,0,.4);font-size:20px">🏠</div>
    <div style="width:3px;height:10px;background:#17251E;border-radius:2px"></div></div>`,
});

function Recenter({ to }: { to: LatLng }) {
  const map = useMap();
  useEffect(() => {
    map.setView(to, map.getZoom(), { animate: true });
  }, [to, map]);
  return null;
}

export default function PostCreate() {
  const t = useT();
  const draft = useApp((s) => s.draft);
  const profile = useApp((s) => s.profile);
  const createPost = useApp((s) => s.createPost);
  const toast = useApp((s) => s.toast);
  const nav = useNavigate();
  const [mode, setMode] = useState<PostMode>("donate");
  const [win, setWin] = useState(WINDOWS[2]);
  const [pos, setPos] = useState<LatLng>(profile.home);
  const [recenter, setRecenter] = useState<LatLng | null>(null);
  const [address, setAddress] = useState(profile.homeLabel);
  const [note, setNote] = useState("");
  const approx = useMemo(() => fuzz(pos, "preview"), [pos]);
  const submitted = useRef(false);

  if (!draft) return submitted.current ? null : <Navigate to="/u" replace />;
  const v = valuate(draft.items);
  const ch = currentChallenge();
  const pts = (m: PostMode) => computePoints(draft.items, { mode: m, challenge: ch }).total;

  const locate = () => {
    if (!navigator.geolocation) return toast("Thiết bị không hỗ trợ định vị", "📍");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const here: LatLng = [p.coords.latitude, p.coords.longitude];
        const [[s, w], [n, e]] = REGION.maxBounds;
        if (here[0] < s || here[0] > n || here[1] < w || here[1] > e) {
          toast("Bạn đang ở ngoài vùng phục vụ (TP. Huế)", "🗺️");
          return;
        }
        setPos(here);
        setRecenter(here);
      },
      () => toast("Chưa lấy được vị trí — kéo ghim trên bản đồ nhé", "📍"),
      { enableHighAccuracy: true, timeout: 8000 },
    );
  };

  const submit = () => {
    submitted.current = true;
    const post = createPost({ mode, window: win, note: note.trim() || undefined, exact: pos, address: address.trim() || "Vị trí trên bản đồ" });
    if (post) nav(`/u/posts/${post.id}`, { replace: true });
  };

  return (
    <Screen tabs={false} className="pb-32" footer={<>
        <Button size="lg" className="w-full" onClick={submit}>
          {t("Đăng lên bản đồ · +5 Hạt")}
        </Button>
      </>}>
      <TopBar title={t("Đăng ve chai")} />
      <div className="px-4 space-y-5">
        {/* Tóm tắt */}
        <div className="flex items-center gap-3 bg-white rounded-3xl p-3 ring-1 ring-line/60 shadow-[var(--shadow-card)]">
          <ItemsCollage items={draft.items} photo={draft.thumb} size={64} />
          <div className="flex-1 min-w-0">
            <div className="text-[12px] text-ink-3">{t("Giá trị ước tính")}</div>
            <div className="text-[22px] font-extrabold tnum tracking-tight">{vnd(v.value)}</div>
            <div className="text-[12px] text-ink-2">
              {t("{n} món · ≈{kg}", { n: v.count, kg: kg(v.kg) })}
            </div>
          </div>
        </div>

        {(draft.items.battery ?? 0) > 0 && (
          <div className="flex gap-2.5 rounded-2xl p-3 text-[12.5px]" style={{ background: "#F4E7F8" }}>
            <span className="text-lg">🔋</span>
            <span>{t("Pin cũ là rác nguy hại nên sẽ không có trong bài đăng. Hãy mang pin tới điểm thu hồi trong mục Thu mua.")}</span>
          </div>
        )}

        {/* Hình thức */}
        <div>
          <div className="text-[14px] font-bold mb-2">{t("Bạn muốn…")}</div>
          <div className="grid grid-cols-2 gap-2.5">
            {(
              [
                { m: "donate" as const, icon: <HandHeart size={22} />, title: t("Tặng cô chú"), sub: t("+20% Hạt · {n} Hạt", { n: pts("donate") }), tone: "text-flame-500 bg-flame-100" },
                { m: "sell" as const, icon: <Wallet size={22} />, title: t("Bán lấy tiền"), sub: t("Nhận ≈{amount} · {n} Hạt", { amount: vnd(v.value * 0.7), n: pts("sell") }), tone: "text-brand-700 bg-brand-100" },
              ]
            ).map((o) => (
              <button
                key={o.m}
                onClick={() => setMode(o.m)}
                className={cx("rounded-3xl p-3.5 text-left ring-2 transition bg-white", mode === o.m ? "ring-ink" : "ring-transparent shadow-[var(--shadow-card)]")}
              >
                <span className={cx("size-10 rounded-2xl grid place-items-center", o.tone)}>{o.icon}</span>
                <span className="block mt-2.5 text-[14.5px] font-bold">{o.title}</span>
                <span className="block text-[11.5px] text-ink-3 mt-0.5">{o.sub}</span>
              </button>
            ))}
          </div>
          {mode === "donate" ? (
            <p className="text-[12px] text-ink-2 mt-2.5 leading-relaxed">{t("💛 Phần lớn người thu gom là cô chú lớn tuổi. Đồ bạn tặng giúp họ có thêm ≈{amount} — và bạn được thưởng thêm Hạt xanh.", { amount: vnd(v.value) })}</p>
          ) : (
            <p className="text-[12px] text-ink-2 mt-2.5 leading-relaxed">{t("Người thu gom sẽ trả bạn khoảng 70% giá vựa (họ cần phần chênh lệch để sống). Giá cuối cùng do hai bên thoả thuận khi cân.")}</p>
          )}
        </div>

        {/* Khung giờ */}
        <div>
          <div className="text-[14px] font-bold mb-2">{t("Khi nào tới lấy được?")}</div>
          <div className="flex flex-wrap gap-2">
            {WINDOWS.map((w) => (
              <Chip key={w} active={win === w} onClick={() => setWin(w)}>
                {t(w)}
              </Chip>
            ))}
          </div>
        </div>

        {/* Vị trí */}
        <div>
          <div className="flex items-center justify-between mb-2">
            <div className="text-[14px] font-bold">{t("Điểm lấy ve chai")}</div>
            <button onClick={locate} className="text-[12.5px] font-semibold text-brand-700 flex items-center gap-1">
              <LocateFixed size={15} /> {t("Vị trí của tôi")}
            </button>
          </div>
          <div className="h-[200px] rounded-3xl overflow-hidden ring-1 ring-line relative">
            <VcMap center={pos} zoom={16} showPilot={false}>
              {recenter && <Recenter to={recenter} />}
              <Circle center={approx} radius={150} pathOptions={{ color: "#1E63B5", weight: 1.5, dashArray: "4 6", fillOpacity: 0.08 }} />
              <Marker
                position={pos}
                icon={homeIcon}
                draggable
                eventHandlers={{
                  dragend: (e) => {
                    const ll = (e.target as L.Marker).getLatLng();
                    setPos([ll.lat, ll.lng]);
                  },
                }}
              />
            </VcMap>
            <div className="absolute top-2 left-2 z-[500] rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold shadow">{t("Kéo ghim 🏠 để chỉnh")}</div>
          </div>
          <input
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder={t("Số nhà, kiệt/hẻm…")}
            className="mt-2.5 w-full h-12 rounded-2xl bg-white ring-1 ring-line px-4 text-[14px] outline-none focus:ring-2 focus:ring-brand-500"
          />
          <div className="mt-2.5 flex gap-2.5 rounded-2xl bg-sky-100 p-3 text-[12px] text-ink-2">
            <EyeOff size={16} className="text-sky-600 shrink-0 mt-0.5" />
            <span>
              <b className="text-ink">{t("Địa chỉ được che.")}</b> {t("Bản đồ công khai chỉ hiện vòng tròn ~150m. Số nhà chỉ hiện cho người thu gom đã nhận chuyến.")}
            </span>
          </div>
        </div>

        <div>
          <div className="text-[14px] font-bold mb-2">{t("Ghi chú cho người thu gom")}</div>
          <textarea
            value={note}
            onChange={(e) => setNote(e.target.value)}
            rows={2}
            placeholder={t("VD: Túi xanh trước cổng, gọi cửa giúp mình…")}
            className="w-full rounded-2xl bg-white ring-1 ring-line p-3.5 text-[14px] outline-none focus:ring-2 focus:ring-brand-500 resize-none"
          />
        </div>
      </div>

          </Screen>
  );
}
