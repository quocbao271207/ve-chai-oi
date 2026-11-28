import { AnimatePresence, motion } from "motion/react";
import { Camera, ChartColumn, Gift, House, Map as MapIcon, Route, Store, User, Users } from "lucide-react";
import { useT } from "../i18n";
import type { ReactNode } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { useApp } from "../lib/store";
import { cx } from "./ui";

/** Khung cuộn của một màn hình bên trong "điện thoại". */
export function Screen({ children, className, tabs = true, footer }: { children: ReactNode; className?: string; tabs?: boolean; footer?: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.22 }} className="absolute inset-0">
      <div className={cx("absolute inset-0 overflow-y-auto no-scrollbar", tabs ? "pb-28" : "pb-6", className)}>{children}</div>
      {footer && (
        <div className="absolute bottom-0 inset-x-0 z-20 bg-gradient-to-t from-paper via-paper to-paper/0 pt-8 px-4 pb-[max(16px,env(safe-area-inset-bottom))]">
          {footer}
        </div>
      )}
    </motion.div>
  );
}

function Tab({ to, icon, label }: { to: string; icon: ReactNode; label: string }) {
  return (
    <NavLink
      to={to}
      end
      className={({ isActive }) =>
        cx("flex-1 flex flex-col items-center justify-center gap-0.5 h-full text-[10.5px] font-semibold transition", isActive ? "text-brand-700" : "text-ink-3")
      }
    >
      {({ isActive }) => (
        <>
          <div className={cx("grid place-items-center h-7 w-12 rounded-full transition", isActive && "bg-brand-100")}>{icon}</div>
          {label}
        </>
      )}
    </NavLink>
  );
}

export function TabBar() {
  const role = useApp((s) => s.role);
  const t = useT();
  const nav = useNavigate();
  const loc = useLocation();
  const hidden =
    ["/u/scan", "/u/result", "/u/post", "/c/trip", "/onboarding", "/impact", "/u/fund"].some((p) => loc.pathname.startsWith(p)) ||
    /^\/u\/buyers\/[^/]+/.test(loc.pathname);
  if (hidden || role === "partner" || loc.pathname === "/p") return null;
  return (
    <div className="absolute bottom-0 inset-x-0 z-[1000] px-3 pb-[max(10px,env(safe-area-inset-bottom))]">
      <div className="relative flex items-center h-[66px] rounded-[26px] bg-white/95 backdrop-blur shadow-[0_8px_30px_-8px_rgb(23_37_30/0.25)] ring-1 ring-line/70 px-1">
        {role === "user" ? (
          <>
            <Tab to="/u" icon={<House size={20} />} label={t("Trang chủ")} />
            <Tab to="/u/buyers" icon={<Store size={20} />} label={t("Thu mua")} />
            <div className="w-[72px] shrink-0" />
            <Tab to="/u/rewards" icon={<Gift size={20} />} label={t("Quà tặng")} />
            <Tab to="/u/me" icon={<User size={20} />} label={t("Tôi")} />
            <button
              aria-label={t("Chụp ve chai")}
              onClick={() => nav("/u/scan")}
              className="absolute left-1/2 -translate-x-1/2 -top-5 size-[64px] rounded-[22px] bg-brand-700 text-white grid place-items-center shadow-[var(--shadow-float)] ring-[5px] ring-paper active:scale-95 transition"
            >
              <Camera size={26} strokeWidth={2.2} />
            </button>
          </>
        ) : (
          <>
            <Tab to="/c" icon={<MapIcon size={20} />} label={t("Bản đồ")} />
            <Tab to="/c/route" icon={<Route size={20} />} label={t("Lộ trình")} />
            <Tab to="/c/team" icon={<Users size={20} />} label={t("Tổ")} />
            <Tab to="/c/earnings" icon={<ChartColumn size={20} />} label={t("Thu nhập")} />
            <Tab to="/c/me" icon={<User size={20} />} label={t("Tôi")} />
          </>
        )}
      </div>
    </div>
  );
}

export function Toasts() {
  const toasts = useApp((s) => s.toasts);
  const t = useT();
  return (
    <div className="absolute top-3 inset-x-0 z-[1500] flex flex-col items-center gap-2 pointer-events-none px-4">
      <AnimatePresence>
        {toasts.map((x) => (
          <motion.div
            key={x.id}
            initial={{ opacity: 0, y: -16, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10 }}
            className="flex items-center gap-2 rounded-2xl bg-ink text-white text-[13px] font-semibold px-4 py-2.5 shadow-lg"
          >
            {x.icon && <span className="text-base">{x.icon}</span>}
            {t(x.text, x.vars)}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
