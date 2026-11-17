import { AnimatePresence, motion } from "motion/react";
import { Image as ImageIcon, ScanLine, Sparkles, X, Zap } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { cx } from "../../components/ui";
import { SAMPLE_SCENES, aiStatus, detectPhoto, sampleDataUrl, toItems, type SampleScene } from "../../lib/detect";
import { loadLocalModel } from "../../lib/localDetect";
import { fileToResizedDataUrl, resizeDataUrl } from "../../lib/image";
import { useApp } from "../../lib/store";
import { averageHash, isNearDuplicate } from "../../lib/imagehash";
import { useT } from "../../i18n";

const STEPS = ["Đang tìm chai, lon, thùng giấy…", "Đang đếm từng loại phế liệu…", "Đang tra giá vựa quanh bạn…", "Sắp xong rồi!"];

export default function Scan() {
  const t = useT();
  const nav = useNavigate();
  const setDraft = useApp((s) => s.setDraft);
  const videoRef = useRef<HTMLVideoElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const camFileRef = useRef<HTMLInputElement>(null);
  const [cam, setCam] = useState<"pending" | "on" | "off">("pending");
  const [photo, setPhoto] = useState<string | null>(null);
  const [step, setStep] = useState(0);
  const abortRef = useRef<AbortController | null>(null);

  // Mở camera sau (nếu trình duyệt cho phép)
  useEffect(() => {
    let stream: MediaStream | null = null;
    let cancelled = false;
    (async () => {
      try {
        if (!navigator.mediaDevices?.getUserMedia) throw new Error("no camera api");
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" }, width: { ideal: 1600 } }, audio: false });
        if (cancelled) return stream.getTracks().forEach((tr) => tr.stop());
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
        setCam("on");
      } catch {
        setCam("off");
      }
    })();
    return () => {
      cancelled = true;
      stream?.getTracks().forEach((tr) => tr.stop());
      abortRef.current?.abort();
    };
  }, []);

  // Máy chủ không có AI → tải sẵn model chạy trên máy để lần chụp đầu không phải chờ.
  useEffect(() => {
    aiStatus().then((on) => {
      if (!on) void loadLocalModel();
    });
  }, []);

  useEffect(() => {
    if (!photo) return;
    setStep(0);
    const timer = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 1100);
    return () => clearInterval(timer);
  }, [photo]);

  /** sample = ảnh mẫu có sẵn: không tính là ảnh trùng khi bấm lại. */
  async function analyzePhoto(dataUrl: string, sample = false) {
    setPhoto(dataUrl);
    const ac = new AbortController();
    abortRef.current = ac;
    try {
      const [res, thumb, hash] = await Promise.all([
        detectPhoto(dataUrl, ac.signal),
        resizeDataUrl(dataUrl, 420, 0.72),
        averageHash(dataUrl).catch(() => ""),
      ]);
      const dup = !sample && !!hash && isNearDuplicate(hash, useApp.getState().photoHashes);
      if (hash && !sample) useApp.getState().rememberPhoto(hash);
      setDraft({ photo: dataUrl, thumb, items: toItems(res.detections), detections: res.detections, source: res.source, note: res.note, noteVars: res.noteVars, duplicate: dup, hazards: res.hazards, aiHazards: res.hazards });
      nav("/u/result", { replace: true });
    } catch {
      /* đã huỷ */
    }
  }

  async function pickSample(s: SampleScene) {
    const url = await sampleDataUrl(s).catch(() => null);
    if (url) analyzePhoto(url, true);
  }

  function shoot() {
    const v = videoRef.current;
    if (!v || !v.videoWidth) return;
    const max = 1280;
    const scale = Math.min(1, max / Math.max(v.videoWidth, v.videoHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(v.videoWidth * scale);
    c.height = Math.round(v.videoHeight * scale);
    c.getContext("2d")!.drawImage(v, 0, 0, c.width, c.height);
    analyzePhoto(c.toDataURL("image/jpeg", 0.85));
  }

  async function onFile(f?: File) {
    if (!f) return;
    analyzePhoto(await fileToResizedDataUrl(f));
  }

  return (
    <div className="absolute inset-0 bg-[#0c1410] text-white flex flex-col overflow-hidden">
      {/* Viewfinder */}
      <div className="relative flex-1 min-h-0">
        {!photo && (
          <video ref={videoRef} playsInline muted className={cx("absolute inset-0 w-full h-full object-cover", cam !== "on" && "hidden")} />
        )}
        {!photo && cam !== "on" && (
          <div className="absolute inset-0 grid place-items-center bg-[radial-gradient(circle_at_50%_40%,#1d3328,#0c1410_70%)]">
            <div className="text-center px-10">
              <div className="mx-auto size-16 rounded-3xl bg-white/10 grid place-items-center mb-4">
                <ScanLine size={30} />
              </div>
              <div className="font-bold text-[16px]">{cam === "pending" ? t("Đang mở camera…") : t("Chụp hoặc chọn ảnh ve chai")}</div>
              <div className="text-white/60 text-[13px] mt-1.5">{t("Chụp tổng quan cả đống — AI sẽ đếm từng loại và báo giá cho bạn.")}</div>
            </div>
          </div>
        )}
        {photo && <img src={photo} alt="" className="absolute inset-0 w-full h-full object-contain bg-black" />}

        {/* Khung ngắm */}
        {!photo && (
          <div className="absolute inset-x-8 top-24 bottom-10 pointer-events-none">
            {["top-0 left-0 border-t-4 border-l-4 rounded-tl-3xl", "top-0 right-0 border-t-4 border-r-4 rounded-tr-3xl", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-3xl", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-3xl"].map((c) => (
              <div key={c} className={cx("absolute size-10 border-sun-500", c)} />
            ))}
          </div>
        )}

        {/* Đang phân tích */}
        <AnimatePresence>
          {photo && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="absolute inset-0">
              <div className="absolute inset-0 bg-brand-900/35" />
              <div className="absolute inset-x-0 h-[3px] bg-sun-500 shadow-[0_0_24px_6px_rgba(245,184,46,.7)] animate-scan" />
              <div className="absolute bottom-6 inset-x-6">
                <div className="rounded-3xl bg-black/60 backdrop-blur p-4 flex items-center gap-3">
                  <div className="size-10 rounded-2xl bg-sun-500 text-ink grid place-items-center shrink-0">
                    <Sparkles size={20} className="animate-pulse" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-[11px] uppercase tracking-wider text-white/60 font-bold">{t("AI đang phân tích")}</div>
                    <AnimatePresence mode="wait">
                      <motion.div key={step} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} className="text-[14px] font-semibold">
                        {t(STEPS[step])}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Thanh trên */}
        <div className="absolute top-0 inset-x-0 flex items-center justify-between p-4">
          <button
            aria-label={t("Đóng")}
            onClick={() => {
              abortRef.current?.abort();
              nav(-1);
            }}
            className="size-10 rounded-full bg-black/40 backdrop-blur grid place-items-center"
          >
            <X size={20} />
          </button>
          <div className="rounded-full bg-black/40 backdrop-blur px-3 py-1.5 text-[12px] font-semibold flex items-center gap-1.5">
            <Zap size={13} className="text-sun-500" /> {t("Định giá bằng AI")}
          </div>
          <div className="size-10" />
        </div>
      </div>

      {/* Điều khiển */}
      {!photo && (
        <div className="shrink-0 pb-[max(18px,env(safe-area-inset-bottom))] pt-4 bg-[#0c1410]">
          <div className="px-4">
            <div className="text-[11.5px] font-bold uppercase tracking-wider text-white/50 mb-2">{t("Không có ve chai ở đây? Thử ảnh mẫu")}</div>
            <div className="flex gap-2.5 overflow-x-auto no-scrollbar pb-1">
              {SAMPLE_SCENES.map((s) => (
                <button key={s.id} onClick={() => pickSample(s)} className="shrink-0 w-[132px] text-left rounded-2xl overflow-hidden bg-white/8 ring-1 ring-white/10 hover:ring-sun-500 transition">
                  <img src={s.src.replace("/samples/", "/samples/thumb/")} alt="" loading="lazy" className="h-[74px] w-full object-cover" />
                  <div className="px-2.5 py-2">
                    <div className="text-[12px] font-bold truncate">{t(s.title)}</div>
                    <div className="text-[10.5px] text-white/55 truncate">{t(s.caption)}</div>
                  </div>
                </button>
              ))}
            </div>
            <a href="/samples/CREDITS.md" target="_blank" rel="noreferrer" className="mt-1 block text-[10px] text-white/35 hover:text-white/60">
              {t("Ảnh mẫu: Wikimedia Commons (CC BY / CC BY-SA / CC0) — xem tác giả")}
            </a>
          </div>
          <div className="flex items-center justify-around mt-4 px-8">
            <button onClick={() => fileRef.current?.click()} className="flex flex-col items-center gap-1 text-[11px] text-white/75">
              <span className="size-12 rounded-2xl bg-white/10 grid place-items-center">
                <ImageIcon size={22} />
              </span>
              {t("Thư viện")}
            </button>
            <button
              aria-label={t("Chụp")}
              onClick={() => (cam === "on" ? shoot() : camFileRef.current?.click())}
              className="size-[78px] rounded-full border-[5px] border-white grid place-items-center active:scale-95 transition"
            >
              <span className="size-[60px] rounded-full bg-sun-500" />
            </button>
            <div className="w-12" />
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
          <input ref={camFileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
        </div>
      )}
    </div>
  );
}
