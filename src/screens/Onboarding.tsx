import { AnimatePresence, motion } from "motion/react";
import { ChevronRight } from "lucide-react";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Plant } from "../components/Plant";
import { LangSwitch } from "../components/LangSwitch";
import { Button, MaterialIcon, cx } from "../components/ui";
import { useApp } from "../lib/store";
import type { Role } from "../lib/types";
import { useT } from "../i18n";
import { TourStartButton } from "../components/Tour";

/** Dịch chuỗi nằm trong JSX khai báo ở cấp module (SLIDES.art). */
function Tx({ s }: { s: string }) {
  const t = useT();
  return <>{t(s)}</>;
}

const SLIDES = [
  {
    title: "Chụp một tấm, biết ngay giá ve chai",
    text: "AI nhận diện chai nhựa, lon nhôm, thùng carton… và gắn giá vựa cho từng loại.",
    art: (
      <div className="relative size-[220px]">
        <div className="absolute inset-0 rounded-[48px] bg-sun-100 rotate-6" />
        <div className="absolute inset-0 rounded-[48px] bg-white shadow-[var(--shadow-card)] grid place-items-center">
          <div className="relative">
            <MaterialIcon id="pet" size={92} className="-rotate-6" />
            <MaterialIcon id="can" size={70} className="absolute -right-14 top-8 rotate-12" />
          </div>
        </div>
        <div className="absolute -left-4 top-10 rounded-full bg-white shadow-lg px-3 py-1.5 text-[12px] font-bold">🧴 ×12 · <span className="text-sky-600"><Tx s="1,6k" /></span></div>
        <div className="absolute -right-6 bottom-12 rounded-full bg-white shadow-lg px-3 py-1.5 text-[12px] font-bold">🥫 ×9 · <span className="text-flame-500"><Tx s="3,8k" /></span></div>
      </div>
    ),
  },
  {
    title: "Đưa tới đúng người cần",
    text: "Đăng lên bản đồ cho cô chú ve chai tới tận nhà — hoặc tự mang tới vựa gần nhất, không cần lộ địa chỉ.",
    art: (
      <div className="relative size-[220px] rounded-[48px] bg-brand-100 overflow-hidden">
        <svg viewBox="0 0 220 220" className="absolute inset-0">
          <path d="M20 170 C70 140 60 80 110 90 S170 40 200 50" stroke="#0E6B47" strokeWidth="6" fill="none" strokeDasharray="2 12" strokeLinecap="round" />
        </svg>
        <div className="absolute left-4 bottom-10 text-[40px]">🏠</div>
        <div className="absolute left-[92px] top-[64px] text-[40px]">🚲</div>
        <div className="absolute right-4 top-6 text-[40px]">🏪</div>
        <div className="absolute right-6 bottom-6 rounded-2xl bg-white px-3 py-2 text-[12px] font-bold shadow"><Tx s="🛡️ Địa chỉ được che" /></div>
      </div>
    ),
  },
  {
    title: "Gom Hạt xanh, cây lớn, quà về",
    text: "Mỗi lần trao ve chai là một lần cây của bạn lớn thêm. Đạt mốc là nhận voucher, quà tặng.",
    art: (
      <div className="relative size-[220px] rounded-[48px] bg-brand-700 grid place-items-center">
        <Plant level={5} size={190} />
        <div className="absolute -right-4 top-8 rounded-2xl bg-sun-500 px-3 py-2 text-[13px] font-extrabold shadow-lg"><Tx s="+48 Hạt" /></div>
        <div className="absolute -left-5 bottom-10 rounded-2xl bg-white px-3 py-2 text-[12px] font-bold shadow-lg"><Tx s="🎁 Voucher 30k" /></div>
      </div>
    ),
  },
];

export default function Onboarding() {
  const t = useT();
  const nav = useNavigate();
  const finish = useApp((s) => s.finishOnboarding);
  const profileName = useApp((s) => s.profile.name);
  const [i, setI] = useState(0);
  const [name, setName] = useState(profileName);
  const last = i === SLIDES.length;

  const go = (role: Role) => {
    finish(role, name.trim() || undefined);
    nav(role === "user" ? "/u" : "/c", { replace: true });
  };

  return (
    <div className="absolute inset-0 flex flex-col bg-paper">
      <div className="flex items-center justify-between px-5 pt-5">
        <div className="flex items-center gap-2">
          <img src="/logo.svg" alt="" className="size-8 rounded-xl" />
          <span className="font-extrabold text-[16px]">Ve Chai Ơi!</span>
        </div>
        <LangSwitch className="ml-auto mr-2" />
        {!last && (
          <button onClick={() => setI(SLIDES.length)} className="text-[13px] font-semibold text-ink-3">
            {t("Bỏ qua")}
          </button>
        )}
      </div>

      <div className="flex-1 relative overflow-hidden">
        <AnimatePresence mode="wait">
          {!last ? (
            <motion.div
              key={i}
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -40 }}
              transition={{ duration: 0.28 }}
              className="absolute inset-0 flex flex-col items-center justify-center px-8 text-center"
            >
              {SLIDES[i].art}
              <h1 className="text-[25px] font-extrabold tracking-tight leading-tight mt-10">{t(SLIDES[i].title)}</h1>
              <p className="text-[14.5px] text-ink-2 mt-3 leading-relaxed">{t(SLIDES[i].text)}</p>
            </motion.div>
          ) : (
            <motion.div key="role" initial={{ opacity: 0, x: 40 }} animate={{ opacity: 1, x: 0 }} className="absolute inset-0 flex flex-col justify-center px-6">
              <h1 className="text-[26px] font-extrabold tracking-tight leading-tight">{t("Bạn là…")}</h1>
              <p className="text-[14px] text-ink-2 mt-1">{t("Có thể đổi vai trò bất cứ lúc nào trong mục Tôi.")}</p>
              <label className="block mt-6 text-[12.5px] font-semibold text-ink-2">{t("Tên của bạn")}</label>
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1.5 w-full h-12 rounded-2xl bg-white ring-1 ring-line px-4 text-[15px] font-semibold outline-none focus:ring-2 focus:ring-brand-500"
              />
              <div className="mt-5 space-y-3">
                <button onClick={() => go("user")} className="w-full flex items-center gap-4 rounded-[26px] bg-white p-4 text-left ring-1 ring-line shadow-[var(--shadow-card)] hover:ring-brand-500 transition">
                  <div className="size-14 rounded-2xl bg-sun-100 grid place-items-center text-[30px]">🏠</div>
                  <div className="flex-1">
                    <div className="text-[16px] font-bold">{t("Hộ gia đình, cửa hàng")}</div>
                    <div className="text-[12.5px] text-ink-3">{t("Tôi có ve chai muốn bán hoặc tặng")}</div>
                  </div>
                  <ChevronRight className="text-ink-3" />
                </button>
                <button onClick={() => go("collector")} className="w-full flex items-center gap-4 rounded-[26px] bg-white p-4 text-left ring-1 ring-line shadow-[var(--shadow-card)] hover:ring-brand-500 transition">
                  <div className="size-14 rounded-2xl bg-brand-100 grid place-items-center text-[30px]">🚲</div>
                  <div className="flex-1">
                    <div className="text-[16px] font-bold">{t("Người thu gom ve chai")}</div>
                    <div className="text-[12.5px] text-ink-3">{t("Tôi muốn biết chỗ nào nhiều ve chai")}</div>
                  </div>
                  <ChevronRight className="text-ink-3" />
                </button>
              </div>
              <div className="mt-6 text-center">
                <div className="text-[12px] text-ink-3 mb-2">{t("Lần đầu xem? Đi một vòng qua cả ba vai trò:")}</div>
                <TourStartButton className="w-full" />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {!last && (
        <div className="px-6 pb-8 flex items-center gap-4">
          <div className="flex gap-1.5 flex-1">
            {SLIDES.map((_, k) => (
              <div key={k} className={cx("h-2 rounded-full transition-all", k === i ? "w-7 bg-brand-700" : "w-2 bg-line")} />
            ))}
          </div>
          <Button size="lg" onClick={() => setI((x) => x + 1)} icon={<ChevronRight size={18} />} className="flex-row-reverse">
            {i === SLIDES.length - 1 ? t("Bắt đầu") : t("Tiếp")}
          </Button>
        </div>
      )}
    </div>
  );
}
