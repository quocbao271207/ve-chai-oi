import { motion } from "motion/react";
import { Camera, Send, ShoppingBag, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useT } from "../i18n";
import { kg, vnd } from "../lib/format";
import { MATERIALS, valuate, type MaterialId } from "../lib/materials";
import { BAG_TARGET_KG, useApp } from "../lib/store";
import { MaterialIcon, Progress } from "./ui";

/** Túi tích luỹ: cộng dồn nhiều lần chụp, đủ ~5kg mới đăng — đúng với mong muốn của các tổ thu gom. */
export function BagCard() {
  const bag = useApp((s) => s.bag);
  const toDraft = useApp((s) => s.bagToDraft);
  const clear = useApp((s) => s.clearBag);
  const nav = useNavigate();
  const t = useT();
  if (!bag) return null;
  const v = valuate(bag.items);
  const ready = v.kg >= BAG_TARGET_KG;
  const ids = (Object.keys(bag.items) as MaterialId[]).filter((k) => bag.items[k]);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="px-4 mt-3">
      <div className={ready ? "rounded-[26px] p-4 bg-brand-50 ring-2 ring-brand-500" : "rounded-[26px] p-4 bg-white ring-1 ring-line/60 shadow-[var(--shadow-card)]"}>
        <div className="flex items-center gap-3">
          <div className="relative size-12 rounded-2xl bg-sun-100 grid place-items-center">
            <ShoppingBag size={22} className="text-sun-600" />
            <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-ink text-white text-[10.5px] font-bold grid place-items-center">{bag.adds}</span>
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[15px] font-extrabold">{t("Túi tích luỹ")}</div>
            <div className="text-[12px] text-ink-3">
              {kg(v.kg)} / {BAG_TARGET_KG}kg · ≈{vnd(v.value)}
            </div>
          </div>
          <button aria-label={t("Bỏ túi")} onClick={clear} className="size-9 rounded-full bg-paper grid place-items-center text-ink-3">
            <Trash2 size={16} />
          </button>
        </div>
        <Progress value={v.kg / BAG_TARGET_KG} className="mt-3" color={ready ? "#1FA06D" : "#F5B82E"} track="#EFEADD" />
        <div className="flex items-center gap-1 mt-2.5">
          {ids.slice(0, 6).map((id) => (
            <span key={id} className="inline-flex items-center gap-0.5 rounded-full pl-0.5 pr-2 py-0.5 text-[11px] font-semibold" style={{ background: MATERIALS[id].tint }}>
              <MaterialIcon id={id} size={16} />×{bag.items[id]}
            </span>
          ))}
        </div>
        <div className="text-[12px] text-ink-2 mt-2.5">
          {ready ? t("Đủ ký rồi! Đăng ngay để các cô chú tới lấy một lần cho gọn.") : t("Còn {kg} nữa là đủ một chuyến đáng đi cho người thu gom.", { kg: kg(BAG_TARGET_KG - v.kg) })}
        </div>
        <div className="flex gap-2 mt-3">
          <button onClick={() => nav("/u/scan")} className="flex-1 h-10 rounded-xl bg-white ring-1 ring-line text-[13px] font-semibold inline-flex items-center justify-center gap-1.5">
            <Camera size={16} /> {t("Chụp thêm")}
          </button>
          <button
            onClick={() => {
              toDraft();
              nav("/u/result");
            }}
            className={ready ? "flex-1 h-10 rounded-xl bg-brand-700 text-white text-[13px] font-semibold inline-flex items-center justify-center gap-1.5" : "flex-1 h-10 rounded-xl bg-paper-2 text-ink-2 text-[13px] font-semibold inline-flex items-center justify-center gap-1.5"}
          >
            <Send size={15} /> {ready ? t("Đăng ngay") : t("Đăng luôn")}
          </button>
        </div>
      </div>
    </motion.div>
  );
}
