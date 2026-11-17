import { ShieldAlert, Sparkles } from "lucide-react";
import { useT } from "../i18n";
import { HAZARDS, HAZARD_LIST, hasSevere, type HazardId } from "../lib/hazards";
import { cx } from "./ui";

/** Người dân: đánh dấu mối nguy trong đống ve chai (AI gợi ý sẵn). */
export function HazardPicker({ value, ai, onToggle }: { value: HazardId[]; ai?: HazardId[]; onToggle: (h: HazardId) => void }) {
  const t = useT();
  return (
    <div className="rounded-3xl bg-white ring-1 ring-line/60 p-3.5">
      <div className="flex items-center gap-2">
        <span className="size-9 rounded-xl bg-flame-100 text-flame-500 grid place-items-center shrink-0">
          <ShieldAlert size={19} />
        </span>
        <div className="min-w-0">
          <div className="text-[14px] font-bold leading-tight">{t("Lá chắn an toàn cho cô chú ve chai")}</div>
          <div className="text-[11.5px] text-ink-3">{t("Có gì nguy hiểm không? Đánh dấu để người thu gom mang găng, dụng cụ trước khi tới.")}</div>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5 mt-3">
        {HAZARD_LIST.map((h) => {
          const on = value.includes(h.id);
          const fromAi = ai?.includes(h.id);
          return (
            <button
              key={h.id}
              aria-pressed={on}
              onClick={() => onToggle(h.id)}
              className={cx(
                "inline-flex items-center gap-1 rounded-full px-2.5 h-8 text-[12px] font-semibold ring-1 transition",
                on ? "bg-flame-500 text-white ring-flame-500" : "bg-white text-ink-2 ring-line hover:ring-ink-3",
              )}
            >
              <span>{h.icon}</span>
              {t(h.name)}
              {fromAi && <Sparkles size={12} className={on ? "text-white/90" : "text-brand-600"} aria-label={t("AI phát hiện")} />}
            </button>
          );
        })}
      </div>
      {ai && ai.length > 0 && (
        <div className="mt-2 text-[11px] text-brand-700 flex items-center gap-1">
          <Sparkles size={12} /> {t("AI đã đánh dấu sẵn {n} mối nguy từ ảnh — bạn kiểm tra lại nhé.", { n: ai.length })}
        </div>
      )}
      {value.length > 0 && (
        <ul className="mt-3 space-y-1.5">
          {value.map((id) => (
            <li key={id} className="flex gap-2 text-[12px] bg-paper rounded-xl px-2.5 py-2">
              <span>{HAZARDS[id].icon}</span>
              <span>
                <b>{t("Chuẩn bị:")}</b> {t(HAZARDS[id].prep)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Người thu gom: cảnh báo trước khi nhận / tới lấy. */
export function HazardAlert({ hazards, compact = false }: { hazards?: HazardId[]; compact?: boolean }) {
  const t = useT();
  if (!hazards?.length) return null;
  const severe = hasSevere(hazards);
  return (
    <div className={cx("rounded-2xl p-3 text-[12.5px]", severe ? "bg-flame-500 text-white" : "bg-sun-100 text-ink")} role="alert">
      <div className="flex items-center gap-1.5 font-bold">
        <ShieldAlert size={16} />
        {severe ? t("Cảnh báo an toàn — cần cẩn thận") : t("Lưu ý an toàn")}
      </div>
      {compact ? (
        <div className="mt-1">{hazards.map((h) => `${HAZARDS[h].icon} ${t(HAZARDS[h].name)}`).join(" · ")}</div>
      ) : (
        <ul className="mt-1.5 space-y-1">
          {hazards.map((h) => (
            <li key={h} className="flex gap-1.5">
              <span>{HAZARDS[h].icon}</span>
              <span>{t(HAZARDS[h].collector)}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/** Câu đọc to cho người thu gom. */
export const hazardSpeech = (hazards: HazardId[] | undefined, t: (s: string) => string) =>
  hazards?.length ? " " + hazards.map((h) => t(HAZARDS[h].collector)).join(" ") : "";
