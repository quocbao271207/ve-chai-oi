import { Suspense, lazy, useEffect, useRef } from "react";
import { BrowserRouter, Navigate, Route, Routes, useNavigate } from "react-router-dom";
import { Celebration } from "./components/Celebration";
import { IntroPanel } from "./components/IntroPanel";
import { TourAutoAdvance, TourFloating, TourPanel, TourStartButton, useTour } from "./components/Tour";
import { LangSwitch } from "./components/LangSwitch";
import { TabBar, Toasts } from "./components/Shell";
import { cx } from "./components/ui";
import { useLang, useT } from "./i18n";
import { COLLECTORS } from "./lib/seed";
import { useApp } from "./lib/store";
import type { Role } from "./lib/types";
import Onboarding from "./screens/Onboarding";
import Home from "./screens/user/Home";

// Tách bundle theo màn hình — tải nhanh màn đầu tiên.
const Scan = lazy(() => import("./screens/user/Scan"));
const Result = lazy(() => import("./screens/user/Result"));
const PostCreate = lazy(() => import("./screens/user/PostCreate"));
const Buyers = lazy(() => import("./screens/user/Buyers"));
const BuyerDetail = lazy(() => import("./screens/user/BuyerDetail"));
const Rewards = lazy(() => import("./screens/user/Rewards"));
const Leaderboard = lazy(() => import("./screens/user/Leaderboard"));
const Me = lazy(() => import("./screens/user/Me"));
const PostDetail = lazy(() => import("./screens/user/PostDetail"));
const CollectorMap = lazy(() => import("./screens/collector/CollectorMap"));
const RoutePlanner = lazy(() => import("./screens/collector/RoutePlanner"));
const Trip = lazy(() => import("./screens/collector/Trip"));
const Team = lazy(() => import("./screens/collector/Team"));
const Earnings = lazy(() => import("./screens/collector/Earnings"));
const CollectorMe = lazy(() => import("./screens/collector/CollectorMe"));
const Partner = lazy(() => import("./screens/partner/Partner"));
const Impact = lazy(() => import("./screens/Impact"));
const Fund = lazy(() => import("./screens/user/Fund"));

/** Hệ số phóng của chế độ chữ to. */
const BIG = 1.15;

const ROLE_HOME: Record<Role, string> = { user: "/u", collector: "/c", partner: "/p" };

/** Mô phỏng: người thu gom gần đó nhận chuyến sau vài giây (bật/tắt trong mục Tôi). */
function useSimulation() {
  const posts = useApp((s) => s.posts);
  const simulate = useApp((s) => s.simulate);
  const claim = useApp((s) => s.claimPost);
  const toast = useApp((s) => s.toast);
  const timers = useRef(new Map<string, number>());
  useEffect(() => {
    if (!simulate) return;
    for (const p of posts) {
      if (!p.mine || p.status !== "open" || timers.current.has(p.id)) continue;
      const c = COLLECTORS[Math.floor(Math.random() * COLLECTORS.length)];
      const t = window.setTimeout(() => {
        const cur = useApp.getState().posts.find((x) => x.id === p.id);
        if (cur?.status !== "open") return;
        claim(p.id, c.id);
        toast("{name} đã nhận chuyến ve chai của bạn", c.avatar, { name: c.name });
      }, 7000);
      timers.current.set(p.id, t);
    }
  }, [posts, simulate, claim, toast]);
}

function RoleSwitch() {
  const role = useApp((s) => s.role);
  const finish = useApp((s) => s.finishOnboarding);
  const nav = useNavigate();
  const t = useT();
  const roles: { id: Role; label: string }[] = [
    { id: "user", label: "🏠 " + t("Người dùng") },
    { id: "collector", label: "🚲 " + t("Người thu gom") },
    { id: "partner", label: "🏢 " + t("Đối tác") },
  ];
  return (
    <div className="grid grid-cols-3 gap-1.5 p-1.5 rounded-2xl bg-white/10">
      {roles.map((r) => (
        <button
          key={r.id}
          onClick={() => {
            finish(r.id);
            nav(ROLE_HOME[r.id]);
          }}
          className={cx("h-11 rounded-xl text-[12.5px] font-bold transition", role === r.id ? "bg-white text-brand-800" : "text-white/80 hover:bg-white/10")}
        >
          {r.label}
        </button>
      ))}
    </div>
  );
}

function ImpactLink() {
  const nav = useNavigate();
  const t = useT();
  return (
    <button
      onClick={() => nav("/impact")}
      className="mt-2 w-full h-11 rounded-2xl bg-sun-500 text-ink text-[13px] font-bold hover:brightness-105 transition"
    >
      🌍 {t("Xem tác động (Impact)")}
    </button>
  );
}

function SidePanel() {
  const touring = useTour((s) => s.step !== null);
  const reset = useApp((s) => s.resetDemo);
  const toast = useApp((s) => s.toast);
  const t = useT();
  return (
    <aside className="hidden lg:flex flex-col w-[400px] shrink-0 text-white">
      <div className="flex items-center gap-3">
        <img src="/logo.svg" alt="" className="size-12 rounded-2xl" />
        <div className="flex-1">
          <div className="text-[26px] font-extrabold tracking-tight leading-none">Ve Chai Ơi!</div>
          <div className="text-white/70 text-[13px] mt-1">{t("Thí điểm tại TP. Huế")}</div>
        </div>
        <LangSwitch dark />
      </div>
      <p className="mt-6 text-[18px] leading-snug font-bold tracking-tight text-white/90">
        {t("Chụp một tấm ảnh, biết ngay đống ve chai")} <span className="text-sun-300">{t("đáng giá bao nhiêu")}</span>
        {t(", rồi đưa nó tới đúng người cần.")}
      </p>
      {touring ? <TourPanel /> : <IntroPanel />}
      {!touring && <TourStartButton dark className="mt-4 w-full" />}
      <div className="mt-7 text-[12px] font-semibold uppercase tracking-wider text-white/60 mb-2">{t("Xem demo dưới vai trò")}</div>
      <RoleSwitch />
      <ImpactLink />
      <button
        onClick={() => {
          reset();
          toast("Đã khôi phục dữ liệu demo", "↺");
        }}
        className="mt-3 self-start text-[12.5px] text-white/70 underline underline-offset-4 hover:text-white"
      >
        {t("Khôi phục dữ liệu demo")}
      </button>
    </aside>
  );
}

function Loading() {
  return (
    <div className="absolute inset-0 grid place-items-center">
      <div className="size-10 rounded-full border-4 border-brand-100 border-t-brand-600 animate-spin" />
    </div>
  );
}

function Frame() {
  const onboarded = useApp((s) => s.onboarded);
  const role = useApp((s) => s.role);
  const lang = useLang((s) => s.lang);
  const bigText = useApp((s) => s.bigText);
  useSimulation();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const home = !onboarded ? "/onboarding" : ROLE_HOME[role];
  return (
    <div className="min-h-full lg:bg-[radial-gradient(1200px_600px_at_20%_10%,#13855A_0%,#0A5638_45%,#07432C_100%)] lg:flex lg:items-center lg:justify-center lg:gap-16 lg:p-8">
      <SidePanel />
      <div
        id="phone"
        className="relative h-dvh w-full overflow-hidden bg-paper lg:h-[min(860px,calc(100dvh-40px))] lg:w-[400px] lg:rounded-[52px] lg:ring-[12px] lg:ring-[#0b1511] lg:shadow-[0_40px_80px_-20px_rgb(0_0_0/0.6)]"
      >
        {/* Chữ to cho cô chú lớn tuổi: phóng cả giao diện, khung vẫn vừa điện thoại. */}
        <div className="absolute left-0 top-0" style={bigText ? { zoom: BIG, width: `${100 / BIG}%`, height: `${100 / BIG}%` } : { width: "100%", height: "100%" }}>
        <Suspense fallback={<Loading />}>
          <Routes>
            <Route path="/" element={<Navigate to={home} replace />} />
            <Route path="/onboarding" element={<Onboarding />} />
            <Route path="/u" element={<Home />} />
            <Route path="/u/scan" element={<Scan />} />
            <Route path="/u/result" element={<Result />} />
            <Route path="/u/post" element={<PostCreate />} />
            <Route path="/u/buyers" element={<Buyers />} />
            <Route path="/u/buyers/:id" element={<BuyerDetail />} />
            <Route path="/u/rewards" element={<Rewards />} />
            <Route path="/u/leaderboard" element={<Leaderboard />} />
            <Route path="/u/me" element={<Me />} />
            <Route path="/u/posts/:id" element={<PostDetail />} />
            <Route path="/c" element={<CollectorMap />} />
            <Route path="/c/route" element={<RoutePlanner />} />
            <Route path="/c/trip" element={<Trip />} />
            <Route path="/c/team" element={<Team />} />
            <Route path="/c/earnings" element={<Earnings />} />
            <Route path="/c/me" element={<CollectorMe />} />
            <Route path="/p" element={<Partner />} />
            <Route path="/impact" element={<Impact />} />
            <Route path="/u/fund" element={<Fund />} />
            <Route path="*" element={<Navigate to={home} replace />} />
          </Routes>
        </Suspense>
        {onboarded && <TabBar />}
        <TourFloating />
        <TourAutoAdvance />
        <Celebration />
        <Toasts />
        </div>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <Frame />
    </BrowserRouter>
  );
}
