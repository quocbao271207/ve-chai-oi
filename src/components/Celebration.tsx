import confetti from "canvas-confetti";
import { AnimatePresence, animate, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { BADGES, MILESTONES } from "../lib/gamification";
import { useApp } from "../lib/store";
import { useT } from "../i18n";
import { Button } from "./ui";

function CountUp({ to }: { to: number }) {
  const [v, setV] = useState(0);
  useEffect(() => {
    const c = animate(0, to, { duration: 1.1, ease: [0.2, 0.8, 0.2, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [to]);
  return <>{v}</>;
}

export function Celebration() {
  const c = useApp((s) => s.celebration);
  const dismiss = useApp((s) => s.dismissCelebration);
  const role = useApp((s) => s.role);
  const nav = useNavigate();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const t = useT();

  useEffect(() => {
    if (!c || !canvasRef.current) return;
    const fire = confetti.create(canvasRef.current, { resize: true });
    const colors = ["#1FA06D", "#F5B82E", "#F06A3F", "#2F8FD8", "#ffffff"];
    fire({ particleCount: 90, spread: 80, origin: { y: 0.35 }, colors, scalar: 0.9 });
    const t = setTimeout(() => fire({ particleCount: 60, spread: 120, origin: { y: 0.3 }, colors, scalar: 0.8 }), 350);
    return () => {
      clearTimeout(t);
      fire.reset();
    };
  }, [c]);

  const show = !!c && role === "user";
  return (
    <AnimatePresence>
      {show && c && (
        <motion.div className="absolute inset-0 z-[1400] flex items-center justify-center p-5" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <div className="absolute inset-0 bg-brand-900/70 backdrop-blur-[2px]" onClick={dismiss} />
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full pointer-events-none" />
          <motion.div
            initial={{ scale: 0.85, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.9, opacity: 0 }}
            transition={{ type: "spring", damping: 18, stiffness: 260 }}
            className="relative w-full bg-white rounded-[32px] p-6 pt-8 text-center shadow-2xl"
          >
            <div className="absolute -top-9 left-1/2 -translate-x-1/2 size-[72px] rounded-[24px] bg-sun-500 grid place-items-center text-[36px] shadow-lg ring-[6px] ring-white">
              🌱
            </div>
            <div className="text-[20px] font-extrabold tracking-tight mt-2">{t(c.title, c.titleVars)}</div>
            {c.subtitle && <div className="text-ink-2 text-[13.5px] mt-1.5 leading-snug">{t(c.subtitle, c.subtitleVars)}</div>}

            <div className="mt-5 inline-flex items-baseline gap-1.5 rounded-2xl bg-brand-50 px-5 py-2.5">
              <span className="text-[34px] font-extrabold text-brand-700 tnum">
                +<CountUp to={c.points} />
              </span>
              <span className="text-[13px] font-bold text-brand-700">{t("Hạt xanh")}</span>
            </div>

            {c.lines.length > 1 && (
              <div className="mt-3 space-y-1 text-left text-[12.5px] bg-paper rounded-2xl p-3">
                {c.lines.map((l) => (
                  <div key={l.label} className="flex justify-between">
                    <span className="text-ink-2">{t(l.label, l.vars)}</span>
                    <span className="font-bold tnum">+{l.pts}</span>
                  </div>
                ))}
              </div>
            )}

            {(c.levelUp || c.badges.length > 0 || c.milestones.length > 0) && (
              <div className="mt-3 space-y-2">
                {c.levelUp && (
                  <div className="flex items-center gap-3 rounded-2xl bg-brand-700 text-white p-3 text-left animate-pop">
                    <span className="text-2xl">🌿</span>
                    <div className="text-[13px]">
                      <div className="font-bold">{t("Lên cấp: {name}!", { name: t(c.levelUp) })}</div>
                      <div className="opacity-80">{t("Cây của bạn vừa lớn thêm một chút.")}</div>
                    </div>
                  </div>
                )}
                {c.badges.map((id) => {
                  const b = BADGES.find((x) => x.id === id)!;
                  return (
                    <div key={id} className="flex items-center gap-3 rounded-2xl bg-sun-100 p-3 text-left animate-pop">
                      <span className="text-2xl">{b.emoji}</span>
                      <div className="text-[13px]">
                        <div className="font-bold">{t("Huy hiệu mới: {name}", { name: t(b.name) })}</div>
                        <div className="text-ink-2">{t(b.desc)}</div>
                      </div>
                    </div>
                  );
                })}
                {c.milestones.map((id) => {
                  const m = MILESTONES.find((x) => x.id === id)!;
                  return (
                    <div key={id} className="flex items-center gap-3 rounded-2xl bg-flame-100 p-3 text-left animate-pop">
                      <span className="text-2xl">{m.emoji}</span>
                      <div className="text-[13px]">
                        <div className="font-bold">{t("Mở khoá quà: {name}", { name: t(m.title) })}</div>
                        <div className="text-ink-2">{t("Vào mục Quà tặng để nhận ngay.")}</div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="mt-5 flex gap-2">
              {c.milestones.length > 0 ? (
                <>
                  <Button variant="secondary" className="flex-1" onClick={dismiss}>
                    {t("Để sau")}
                  </Button>
                  <Button
                    variant="sun"
                    className="flex-1"
                    onClick={() => {
                      dismiss();
                      nav("/u/rewards");
                    }}
                  >
                    {t("Nhận quà")} 🎁
                  </Button>
                </>
              ) : (
                <Button className="flex-1" onClick={dismiss}>
                  {t("Tuyệt vời!")}
                </Button>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
