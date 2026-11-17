import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, Minus, Plus, X } from "lucide-react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import { ART } from "../lib/art";
import { MATERIALS, type Items, type MaterialId } from "../lib/materials";
import { t } from "../i18n";

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(" ");

// ---------------- Button ----------------
type BtnVariant = "primary" | "secondary" | "ghost" | "sun" | "dark" | "danger";
const BTN: Record<BtnVariant, string> = {
  primary: "bg-brand-700 text-white hover:bg-brand-800 shadow-[var(--shadow-float)]",
  secondary: "bg-white text-ink ring-1 ring-line hover:bg-paper",
  ghost: "bg-transparent text-brand-700 hover:bg-brand-50",
  sun: "bg-sun-500 text-ink hover:bg-sun-300 shadow-[0_10px_24px_-10px_rgb(217_154_11/0.8)]",
  dark: "bg-ink text-white hover:bg-black",
  danger: "bg-white text-flame-500 ring-1 ring-flame-100 hover:bg-flame-100",
};

export function Button({
  variant = "primary",
  size = "md",
  className,
  children,
  icon,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" | "lg"; icon?: ReactNode }) {
  return (
    <button
      {...rest}
      className={cx(
        "inline-flex items-center justify-center gap-2 font-semibold transition active:scale-[0.97] disabled:opacity-45 disabled:active:scale-100",
        size === "sm" && "h-9 px-3.5 text-[13px] rounded-xl",
        size === "md" && "h-11 px-4 text-[14px] rounded-2xl",
        size === "lg" && "h-14 px-5 text-[15px] rounded-2xl",
        BTN[variant],
        className,
      )}
    >
      {icon}
      {children}
    </button>
  );
}

export function Card({ className, children, onClick }: { className?: string; children: ReactNode; onClick?: () => void }) {
  const Comp = onClick ? "button" : "div";
  return (
    <Comp
      onClick={onClick}
      className={cx(
        "block w-full text-left bg-white rounded-3xl shadow-[var(--shadow-card)] ring-1 ring-line/60",
        onClick && "transition active:scale-[0.99] hover:ring-brand-300",
        className,
      )}
    >
      {children}
    </Comp>
  );
}

export function Chip({
  active,
  children,
  onClick,
  className,
  color,
}: {
  active?: boolean;
  children: ReactNode;
  onClick?: () => void;
  className?: string;
  color?: string;
}) {
  return (
    <button
      onClick={onClick}
      style={active && color ? { background: color, borderColor: color } : undefined}
      className={cx(
        "shrink-0 inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-[13px] font-semibold border transition",
        active ? "bg-ink text-white border-ink" : "bg-white text-ink-2 border-line hover:border-ink-3",
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Pill({ children, className, style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <span style={style} className={cx("inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold", className)}>
      {children}
    </span>
  );
}

export function Progress({ value, className, color = "var(--color-brand-500)", track = "var(--color-brand-100)", h = 8 }: { value: number; className?: string; color?: string; track?: string; h?: number }) {
  return (
    <div className={cx("w-full rounded-full overflow-hidden", className)} style={{ background: track, height: h }}>
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${Math.max(0, Math.min(1, value)) * 100}%` }}
        transition={{ duration: 0.9, ease: [0.2, 0.8, 0.2, 1] }}
      />
    </div>
  );
}

export function Stepper({ value, onChange, min = 0 }: { value: number; onChange: (n: number) => void; min?: number }) {
  return (
    <div className="inline-flex items-center rounded-full bg-paper ring-1 ring-line">
      <button aria-label={t("Giảm")} className="size-8 grid place-items-center rounded-full text-ink-2 hover:bg-white disabled:opacity-30" disabled={value <= min} onClick={() => onChange(Math.max(min, value - 1))}>
        <Minus size={15} strokeWidth={2.6} />
      </button>
      <span className="w-8 text-center text-[14px] font-bold tnum">{value}</span>
      <button aria-label={t("Tăng")} className="size-8 grid place-items-center rounded-full text-ink-2 hover:bg-white" onClick={() => onChange(value + 1)}>
        <Plus size={15} strokeWidth={2.6} />
      </button>
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { value: T; label: ReactNode }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex p-1 rounded-2xl bg-paper-2 gap-1">
      {options.map((o) => (
        <button
          key={o.value}
          onClick={() => onChange(o.value)}
          className={cx("relative flex-1 h-9 rounded-xl text-[13px] font-semibold transition", value === o.value ? "text-ink" : "text-ink-3")}
        >
          {value === o.value && <motion.span layoutId={`seg-${options.map((x) => x.value).join()}`} className="absolute inset-0 rounded-xl bg-white shadow-[var(--shadow-card)]" />}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// ---------------- Header ----------------
export function TopBar({ title, back = true, right, transparent, onBack }: { title?: ReactNode; back?: boolean; right?: ReactNode; transparent?: boolean; onBack?: () => void }) {
  const nav = useNavigate();
  return (
    <div className={cx("sticky top-0 z-30 flex items-center gap-2 px-4 h-14", !transparent && "bg-paper/90 backdrop-blur-md")}>
      {back && (
        <button aria-label={t("Quay lại")} onClick={() => (onBack ? onBack() : nav(-1))} className="size-10 -ml-1 grid place-items-center rounded-full bg-white shadow-[var(--shadow-card)] ring-1 ring-line/60">
          <ChevronLeft size={20} />
        </button>
      )}
      <div className="flex-1 min-w-0 text-[16px] font-bold truncate">{title}</div>
      {right}
    </div>
  );
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex items-end justify-between mb-3 mt-7 px-0.5">
      <h2 className="text-[17px] font-bold tracking-tight">{children}</h2>
      {action}
    </div>
  );
}

// ---------------- Bottom sheet ----------------
export function Sheet({ open, onClose, children, title }: { open: boolean; onClose: () => void; children: ReactNode; title?: ReactNode }) {
  const host = typeof document !== "undefined" ? document.getElementById("phone") : null;
  const node = (
    <AnimatePresence>
      {open && (
        <div className="absolute inset-0 z-[1200] flex flex-col justify-end">
          <motion.div className="absolute inset-0 bg-ink/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <motion.div
            className="relative bg-white rounded-t-[28px] shadow-[var(--shadow-sheet)] max-h-[88%] flex flex-col"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 30, stiffness: 320 }}
          >
            <div className="pt-2.5 pb-1 grid place-items-center">
              <div className="h-1.5 w-10 rounded-full bg-line" />
            </div>
            {title && (
              <div className="flex items-center px-5 pt-1 pb-2">
                <div className="flex-1 text-[17px] font-bold">{title}</div>
                <button aria-label={t("Đóng")} onClick={onClose} className="size-9 grid place-items-center rounded-full bg-paper">
                  <X size={18} />
                </button>
              </div>
            )}
            <div className="overflow-y-auto no-scrollbar px-5 pb-[max(20px,env(safe-area-inset-bottom))]">{children}</div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
  return host ? createPortal(node, host) : node;
}

// ---------------- Minh hoạ phế liệu ----------------
export function MaterialIcon({ id, size = 28, className }: { id: MaterialId; size?: number; className?: string }) {
  return <svg viewBox="0 0 64 64" width={size} height={size} className={className} dangerouslySetInnerHTML={{ __html: ART[id] }} />;
}

export function MaterialBadge({ id, size = 44 }: { id: MaterialId; size?: number }) {
  const m = MATERIALS[id];
  return (
    <div className="grid place-items-center rounded-2xl shrink-0" style={{ width: size, height: size, background: m.tint }}>
      <MaterialIcon id={id} size={size * 0.72} />
    </div>
  );
}

/** Ảnh thu nhỏ cho bài đăng không có ảnh: cụm minh hoạ các loại phế liệu. */
export function ItemsCollage({ items, size = 64, photo, className }: { items: Items; size?: number; photo?: string; className?: string }) {
  const ids = (Object.keys(items) as MaterialId[]).filter((k) => items[k]).sort((a, b) => (items[b] ?? 0) - (items[a] ?? 0));
  if (photo)
    return <img src={photo} alt="" className={cx("object-cover rounded-2xl shrink-0", className)} style={{ width: size, height: size }} />;
  const main = ids[0] ?? "pet";
  return (
    <div className={cx("relative rounded-2xl shrink-0 overflow-hidden", className)} style={{ width: size, height: size, background: MATERIALS[main].tint }}>
      {ids.slice(0, 3).map((id, i) => (
        <MaterialIcon
          key={id}
          id={id}
          size={size * (i === 0 ? 0.62 : 0.45)}
          className="absolute"
        />
      )).map((el, i) => (
        <div
          key={i}
          className="absolute"
          style={{
            left: [size * 0.08, size * 0.5, size * 0.42][i],
            top: [size * 0.2, size * 0.06, size * 0.5][i],
            transform: `rotate(${[-8, 10, -4][i]}deg)`,
          }}
        >
          {el}
        </div>
      ))}
    </div>
  );
}

export function Empty({ emoji, title, text, action }: { emoji: string; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-6">
      <div className="text-5xl mb-3">{emoji}</div>
      <div className="font-bold text-[16px]">{title}</div>
      {text && <div className="text-ink-3 text-[13px] mt-1 max-w-[260px]">{text}</div>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatBox({ label, value, sub, tone = "brand" }: { label: string; value: ReactNode; sub?: ReactNode; tone?: "brand" | "sun" | "flame" | "sky" }) {
  const bg = { brand: "bg-brand-50", sun: "bg-sun-100", flame: "bg-flame-100", sky: "bg-sky-100" }[tone];
  return (
    <div className={cx("rounded-2xl p-3", bg)}>
      <div className="text-[11px] font-semibold text-ink-2">{label}</div>
      <div className="text-[19px] font-extrabold tracking-tight tnum mt-0.5">{value}</div>
      {sub && <div className="text-[11px] text-ink-3 mt-0.5">{sub}</div>}
    </div>
  );
}
