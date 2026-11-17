import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Minus, Play, X } from "lucide-react";
import { useEffect } from "react";
import { create } from "zustand";
import { matchPath, useLocation, useNavigate } from "react-router-dom";
import { useT } from "../i18n";
import { useApp } from "../lib/store";
import type { Role } from "../lib/types";
import { cx } from "./ui";

/**
 * Tour demo có hướng dẫn (~2 phút) cho giám khảo/người xem lần đầu: đi qua đúng 7 màn thể hiện
 * vấn đề → giải pháp → tác động. Người xem tự bấm (chụp ảnh mẫu, đánh dấu mối nguy…); tour tự sang
 * bước kế khi họ tới đúng màn.
 */
interface Step {
  path: string;
  role: Role;
  title: string;
  text: string;
  /** Việc người xem nên bấm ở bước này */
  act?: string;
  /** Cần có kết quả quét — chưa có thì đưa về màn chụp */
  needsDraft?: boolean;
}

const STEPS: Step[] = [
  { path: "/u", role: "user", title: "1. Ve chai trong nhà là tiền", text: "Hộ gia đình vứt đồ bán được vì không biết giá, không biết bán cho ai.", act: "Bấm nút camera ở giữa thanh dưới" },
  { path: "/u/scan", role: "user", title: "2. Một tấm ảnh", text: "AI (Claude trên máy chủ, hoặc YOLO chạy ngay trong trình duyệt khi offline) nhận diện từng vật.", act: "Chọn ảnh mẫu “Đống máy tính cũ”" },
  {
    path: "/u/result",
    role: "user",
    needsDraft: true,
    title: "3. Giá gắn trên từng vật + Lá chắn an toàn",
    text: "Khung và giá cho từng loại. Kéo xuống: đánh dấu kính vỡ, kim tiêm, pin phồng để cô chú ve chai biết trước.",
    act: "Kéo xuống, bấm “Thuỷ tinh vỡ”",
  },
  { path: "/c", role: "collector", title: "4. Người thu gom thấy hàng — và mối nguy", text: "Vùng nóng theo giá trị. Ghim ⚠️ báo trước điểm có vật nguy hiểm.", act: "Bấm thẻ “Vùng 1”, rồi bấm một ghim có ⚠️" },
  { path: "/c/route", role: "collector", title: "5. Lộ trình kiếm nhiều nhất", text: "Giải bài toán Orienteering có tải trọng: chọn điểm + thứ tự đi. Trung bình +62% thu nhập so với đi nhà gần nhất (550 kịch bản).", act: "Đổi phương tiện / thời gian, xem % thay đổi" },
  { path: "/p", role: "partner", title: "6. Dữ liệu đã xác minh cho EPR", text: "Nhãn hàng phải đạt tỷ lệ tái chế bắt buộc: mỗi kg ở đây đều có QR bàn giao + phiếu cân.", act: "Thử nút CSV" },
  { path: "/impact", role: "partner", title: "7. Tác động đo được", text: "Tấn ve chai, CO₂, thu nhập người thu gom, cảnh báo an toàn — và dự phóng khi mở rộng.", act: "Kéo thanh “Số hộ tham gia”" },
];

export const useTour = create<{ step: number | null; min: boolean; set: (s: number | null) => void; setMin: (m: boolean) => void }>()((set) => ({
  step: null,
  min: false,
  set: (step) => set({ step, min: false }),
  setMin: (min) => set({ min }),
}));

function useTourNav() {
  const nav = useNavigate();
  const finish = useApp((s) => s.finishOnboarding);
  const set = useTour((s) => s.set);
  return (i: number | null) => {
    set(i);
    if (i === null) return;
    const st = STEPS[i];
    const s = useApp.getState();
    if (!s.onboarded || s.role !== st.role) finish(st.role);
    nav(st.needsDraft && !s.draft ? "/u/scan" : st.path);
  };
}

/** Tự sang bước kế khi người xem tự tới đúng màn của bước đó (vd. chụp xong → màn kết quả). */
export function TourAutoAdvance() {
  const step = useTour((s) => s.step);
  const set = useTour((s) => s.set);
  const { pathname } = useLocation();
  useEffect(() => {
    if (step === null) return;
    const next = STEPS[step + 1];
    if (next && matchPath({ path: next.path, end: true }, pathname)) set(step + 1);
  }, [pathname, step, set]);
  return null;
}

export function TourStartButton({ className, dark }: { className?: string; dark?: boolean }) {
  const t = useT();
  const go = useTourNav();
  return (
    <button
      onClick={() => go(0)}
      className={cx(
        "inline-flex items-center justify-center gap-2 h-11 px-4 rounded-2xl text-[13px] font-bold transition",
        dark ? "bg-white text-brand-800 hover:bg-white/90" : "bg-brand-700 text-white",
        className,
      )}
    >
      <Play size={16} /> {t("Demo có hướng dẫn · 2 phút")}
    </button>
  );
}

function StepBody({ i, compact }: { i: number; compact?: boolean }) {
  const t = useT();
  const go = useTourNav();
  const st = STEPS[i];
  return (
    <>
      <div className="flex items-center gap-1 mb-1.5">
        {STEPS.map((_, k) => (
          <button key={k} aria-label={t("Bước {n}", { n: k + 1 })} onClick={() => go(k)} className={cx("h-1.5 rounded-full transition-all", k === i ? "w-6 bg-sun-300" : k < i ? "w-3 bg-white/70" : "w-3 bg-white/25")} />
        ))}
      </div>
      <div className={cx("font-extrabold leading-tight", compact ? "text-[14px]" : "text-[20px]")}>{t(st.title)}</div>
      <p className={cx("text-white/80 mt-1", compact ? "text-[12px]" : "text-[13.5px]")}>{t(st.text)}</p>
      {st.act && (
        <div className={cx("mt-2 inline-flex items-start gap-1.5 rounded-xl bg-sun-300/15 text-sun-100 font-semibold px-2.5 py-1.5", compact ? "text-[11.5px]" : "text-[12.5px]")}>
          👉 {t(st.act)}
        </div>
      )}
      <div className="flex items-center gap-2 mt-3">
        <button disabled={i === 0} onClick={() => go(i - 1)} className="h-9 px-3 rounded-xl bg-white/10 text-[12.5px] font-semibold disabled:opacity-30 inline-flex items-center gap-1">
          <ChevronLeft size={15} /> {t("Trước")}
        </button>
        {i < STEPS.length - 1 ? (
          <button onClick={() => go(i + 1)} className="ml-auto h-9 px-3.5 rounded-xl bg-sun-500 text-ink text-[12.5px] font-bold inline-flex items-center gap-1">
            {t("Tiếp")} <ChevronRight size={15} />
          </button>
        ) : (
          <button onClick={() => go(null)} className="ml-auto h-9 px-3.5 rounded-xl bg-sun-500 text-ink text-[12.5px] font-bold">
            {t("Xong — tự khám phá")}
          </button>
        )}
      </div>
    </>
  );
}

/** Desktop: tour nằm trong panel bên trái (không che màn hình điện thoại). */
export function TourPanel() {
  const step = useTour((s) => s.step);
  const set = useTour((s) => s.set);
  const t = useT();
  if (step === null) return null;
  return (
    <motion.div key={step} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="mt-7 rounded-3xl bg-white/[0.09] ring-1 ring-sun-300/40 p-5 relative">
      <div className="flex items-center text-[12px] font-semibold uppercase tracking-wider text-sun-300 mb-2">
        ▶ {t("Demo có hướng dẫn")} · {step + 1}/{STEPS.length}
        <button aria-label={t("Thoát demo")} onClick={() => set(null)} className="ml-auto size-7 rounded-full bg-white/10 grid place-items-center text-white">
          <X size={14} />
        </button>
      </div>
      <StepBody i={step} />
    </motion.div>
  );
}

/** Điện thoại / màn hẹp: thẻ nổi, thu nhỏ được. */
export function TourFloating() {
  const step = useTour((s) => s.step);
  const min = useTour((s) => s.min);
  const setMin = useTour((s) => s.setMin);
  const set = useTour((s) => s.set);
  const t = useT();
  return (
    <div className="lg:hidden absolute top-2 inset-x-2 z-[2000] pointer-events-none">
      <AnimatePresence>
        {step !== null && (
          <motion.div
            key={min ? "min" : `s${step}`}
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="pointer-events-auto rounded-[22px] bg-ink/95 text-white shadow-xl backdrop-blur p-3"
          >
            <div className="flex items-center text-[11px] font-bold uppercase tracking-wider text-sun-300">
              ▶ {t("Demo")} {step + 1}/{STEPS.length}
              {min && <span className="ml-2 normal-case tracking-normal text-white truncate">{t(STEPS[step].title)}</span>}
              <button aria-label={min ? t("Mở rộng") : t("Thu nhỏ")} onClick={() => setMin(!min)} className="ml-auto size-7 rounded-full bg-white/10 grid place-items-center">
                {min ? <ChevronRight size={14} className="rotate-90" /> : <Minus size={14} />}
              </button>
              <button aria-label={t("Thoát demo")} onClick={() => set(null)} className="ml-1 size-7 rounded-full bg-white/10 grid place-items-center">
                <X size={14} />
              </button>
            </div>
            {!min && (
              <div className="mt-1.5">
                <StepBody i={step} compact />
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
