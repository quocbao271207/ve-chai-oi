import { Clock, MessageCircle, Phone, ScanLine, Star, Trash2 } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { Circle, Marker } from "react-leaflet";
import { Navigate, useNavigate, useParams } from "react-router-dom";
import { Screen } from "../../components/Shell";
import { Button, MaterialBadge, Pill, TopBar, cx } from "../../components/ui";
import { VcMap, valuePin } from "../../components/VcMap";
import { MATERIALS, unitPrice, type MaterialId } from "../../lib/materials";
import { COLLECTORS } from "../../lib/seed";
import { useApp } from "../../lib/store";
import { VEHICLES } from "../../lib/routing";
import { kg, timeAgo, vnd, vndShort } from "../../lib/format";
import { useT } from "../../i18n";

const STATUS = {
  open: { label: "Đang chờ người nhận", cls: "bg-sun-100 text-ink" },
  claimed: { label: "Người thu gom đang tới", cls: "bg-brand-100 text-brand-800" },
  done: { label: "Hoàn tất", cls: "bg-brand-700 text-white" },
  cancelled: { label: "Đã huỷ", cls: "bg-paper-2 text-ink-3" },
};

export default function PostDetail() {
  const t = useT();
  const { id } = useParams();
  const post = useApp((s) => s.posts.find((p) => p.id === id));
  const complete = useApp((s) => s.completePost);
  const cancel = useApp((s) => s.cancelPost);
  const toast = useApp((s) => s.toast);
  const nav = useNavigate();
  if (!post) return <Navigate to="/u" replace />;
  const c = COLLECTORS.find((x) => x.id === post.claimedBy);
  const ids = (Object.keys(post.items) as MaterialId[]).filter((k) => post.items[k]);
  const main = ids[0] ?? "pet";

  return (
    <Screen tabs={false} className="pb-10">
      <div className="relative h-[230px]">
        <VcMap center={post.exact} zoom={16} interactive={false} showPilot={false}>
          <Circle center={post.approx} radius={150} pathOptions={{ color: "#1E63B5", weight: 1.5, dashArray: "4 6", fillOpacity: 0.07 }} />
          <Marker position={post.exact} icon={valuePin(vndShort(post.value), main, { mine: true, donate: post.mode === "donate" })} />
        </VcMap>
        <div className="absolute inset-x-0 top-0 z-[500]">
          <TopBar transparent onBack={() => nav("/u")} />
        </div>
        <div className="absolute bottom-10 left-4 z-[500] rounded-full bg-white/95 px-2.5 py-1 text-[11px] font-semibold shadow">{t("Người khác chỉ thấy vòng tròn xanh")}</div>
      </div>

      <div className="relative -mt-7 z-10 rounded-t-[28px] bg-paper px-4 pt-5">
        <div className="flex items-center justify-between">
          <Pill className={STATUS[post.status].cls}>{t(STATUS[post.status].label)}</Pill>
          <span className="text-[11.5px] text-ink-3">{t("Đăng {time}", { time: timeAgo(post.createdAt) })}</span>
        </div>
        <div className="mt-2 text-[28px] font-extrabold tracking-tight tnum">{vnd(post.value)}</div>
        <div className="text-[13px] text-ink-2">
          {post.mode === "donate" ? t("💛 Tặng người thu gom") : t("💵 Bán")} · ≈{kg(post.kg)} · <Clock size={12} className="inline -mt-0.5" /> {t(post.window)}
        </div>

        {/* Người thu gom */}
        {c && post.status !== "cancelled" && (
          <div className="mt-4 bg-white rounded-3xl p-4 ring-1 ring-line/60 shadow-[var(--shadow-card)]">
            <div className="flex items-center gap-3">
              <div className="size-14 rounded-2xl grid place-items-center text-[30px]" style={{ background: `${c.color}1A` }}>
                {c.avatar}
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[16px] font-bold">{t(c.name)}</div>
                <div className="text-[12px] text-ink-3 flex items-center gap-1.5">
                  <Star size={12} className="fill-sun-500 text-sun-500" /> {c.rating} · {t("{n} chuyến", { n: c.trips })} · {VEHICLES[c.vehicle].emoji} {t("{n} năm nghề", { n: c.years })}
                </div>
              </div>
              <div className="flex gap-1.5">
                <button aria-label={t("Nhắn tin")} onClick={() => toast("Tin nhắn sẽ có ở bản chính thức", "💬")} className="size-10 rounded-full bg-paper grid place-items-center">
                  <MessageCircle size={18} />
                </button>
                <button aria-label={t("Gọi")} onClick={() => toast("Số điện thoại được ẩn để bảo vệ hai bên", "🛡️")} className="size-10 rounded-full bg-brand-700 text-white grid place-items-center">
                  <Phone size={17} />
                </button>
              </div>
            </div>
            {post.status === "claimed" && (
              <div className="mt-3 rounded-2xl bg-brand-50 px-3 py-2 text-[12.5px] text-brand-800 font-semibold">
                {t("🚲 Dự kiến tới trong khoảng {n} phút", { n: post.etaMin ?? 20 })}
              </div>
            )}
          </div>
        )}

        {/* QR bàn giao */}
        {post.status === "claimed" && (
          <div className="mt-3 bg-white rounded-3xl p-4 ring-1 ring-line/60 text-center">
            <div className="text-[14px] font-bold">{t("Mã bàn giao")}</div>
            <div className="text-[12px] text-ink-3 mt-0.5">{t("Khi {name} tới, cho họ quét mã để xác nhận & nhận Hạt xanh.", { name: c ? t(c.name) : t("người thu gom") })}</div>
            <div className="mx-auto w-fit my-3 p-3 rounded-2xl ring-1 ring-line">
              <QRCodeSVG value={`VCO-POST|${post.id}`} size={150} fgColor="#17251E" />
            </div>
            <Button variant="sun" className="w-full" icon={<ScanLine size={18} />} onClick={() => complete(post.id)}>
              {t("Mô phỏng: {name} đã quét mã", { name: c ? t(c.name) : t("người thu gom") })}
            </Button>
          </div>
        )}
        {post.status === "open" && (
          <div className="mt-4 rounded-3xl bg-sun-100 p-4 flex gap-3 items-center">
            <div className="relative size-10 grid place-items-center">
              <span className="absolute inset-0 rounded-full bg-sun-500/40 animate-pulse-ring" />
              <span className="size-3.5 rounded-full bg-sun-600" />
            </div>
            <div className="text-[12.5px] text-ink-2">
              <b className="text-ink">{t("Đang báo cho người thu gom quanh {area}.", { area: post.area })}</b> {t("Thường chỉ mất vài phút để có người nhận.")}
            </div>
          </div>
        )}

        {/* Danh sách đồ */}
        <div className="mt-5 text-[15px] font-bold mb-2">{t("Gồm có")}</div>
        <div className="bg-white rounded-3xl ring-1 ring-line/60 divide-y divide-line/70">
          {ids.map((id) => (
            <div key={id} className="flex items-center gap-3 p-3">
              <MaterialBadge id={id} size={38} />
              <div className="flex-1 text-[13.5px] font-semibold">
                {t(MATERIALS[id].name)} <span className="text-ink-3 font-medium">×{post.items[id]}</span>
              </div>
              <div className="text-[13px] font-bold tnum">{vnd(unitPrice(id) * (post.items[id] ?? 0))}</div>
            </div>
          ))}
        </div>
        {post.photo && <img src={post.photo} alt="" className="mt-3 rounded-3xl w-full" />}
        <div className={cx("mt-3 text-[12.5px] text-ink-2 bg-white rounded-2xl p-3 ring-1 ring-line/60")}>
          📍 {post.address}
          {post.note && <div className="mt-1">📝 {t(post.note)}</div>}
        </div>

        {post.status === "open" && (
          <Button
            variant="danger"
            className="w-full mt-4"
            icon={<Trash2 size={16} />}
            onClick={() => {
              cancel(post.id);
              toast("Đã huỷ bài đăng", "🗑️");
              nav("/u");
            }}
          >
            {t("Huỷ bài đăng")}
          </Button>
        )}
      </div>
    </Screen>
  );
}
