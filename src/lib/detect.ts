import { currentLang } from "../i18n";
import { MATERIALS, type Items, type MaterialId } from "./materials";
import { detectLocal } from "./localDetect";
import { parseHazards, type HazardId } from "./hazards";

export interface Detection {
  material: MaterialId;
  count: number;
  /** [x, y, w, h] chuẩn hoá 0..1 theo kích thước ảnh */
  box: [number, number, number, number] | null;
  confidence?: number;
}

export interface DetectResult {
  detections: Detection[];
  source: "ai" | "device" | "sample" | "manual";
  note?: string;
  noteVars?: Record<string, string | number>;
  /** Mối nguy cho người thu gom mà AI thấy trong ảnh (kính vỡ, kim tiêm…). */
  hazards?: HazardId[];
}

export const toItems = (ds: Detection[]): Items => {
  const it: Items = {};
  for (const d of ds) it[d.material] = (it[d.material] ?? 0) + d.count;
  return it;
};

/** Không gọi được AI trên máy chủ → thử model YOLO chạy ngay trên máy, cuối cùng mới nhập tay. */
async function fallback(note: string, dataUrl: string): Promise<DetectResult> {
  const local = await detectLocal(dataUrl).catch(() => null);
  if (local)
    return {
      detections: local.detections,
      source: "device",
      note: local.detections.length
        ? "AI chạy ngay trên máy (không cần mạng) nhận diện trong {ms}ms — kiểm tra lại số lượng bên dưới nhé."
        : "AI trên máy chưa nhận ra vật nào — bạn chọn loại phế liệu bên dưới nhé.",
      noteVars: { ms: local.ms },
    };
  return { detections: [], source: "manual", note };
}

/** Gửi ảnh lên server để Claude nhận diện; lỗi hoặc chưa có khoá → model trên máy → nhập tay. */
export async function detectPhoto(dataUrl: string, signal?: AbortSignal): Promise<DetectResult> {
  try {
    const res = await fetch("/api/detect", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ image: dataUrl, lang: currentLang() }),
      signal,
    });
    // Bản deploy tĩnh (Vercel/Netlify/GitHub Pages) không có /api: host trả 404 hoặc index.html.
    // Không phải JSON → coi như không có máy chủ AI và chạy model ngay trên máy.
    if (!(res.headers.get("content-type") ?? "").includes("application/json"))
      return fallback("Không kết nối được máy chủ AI — bạn chọn loại phế liệu bên dưới nhé.", dataUrl);
    const body = await res.json().catch(() => ({}));
    if (!res.ok)
      return fallback(
        body?.error === "no_key"
          ? "Chưa cấu hình AI trên máy chủ — bạn chọn loại phế liệu bên dưới nhé."
          : "AI đang bận — bạn chọn loại phế liệu bên dưới nhé.",
        dataUrl,
      );
    return { detections: body.detections ?? [], source: "ai", note: body.summary, hazards: parseHazards(body.hazards) };
  } catch (e) {
    if ((e as Error).name === "AbortError") throw e;
    return fallback("Không kết nối được máy chủ AI — bạn chọn loại phế liệu bên dưới nhé.", dataUrl);
  }
}

export async function aiStatus(): Promise<boolean> {
  try {
    const r = await fetch("/api/health");
    if (!(r.headers.get("content-type") ?? "").includes("application/json")) return false;
    const b = await r.json();
    return !!b.ai;
  } catch {
    return false;
  }
}

// ---------------- Ảnh mẫu THẬT (public/samples, nguồn: CREDITS.md) ----------------
// Chạy qua đúng đường nhận diện như ảnh người dùng chụp (AI máy chủ hoặc model trên máy) để test thật.
export interface SampleScene {
  id: string;
  title: string;
  caption: string;
  src: string;
}

export const SAMPLE_SCENES: SampleScene[] = [
  { id: "bag", title: "Túi ve chai trong nhà", caption: "Chai nhựa, lon nhôm", src: "/samples/mixed-2.jpg" },
  { id: "heap", title: "Đống lon chai", caption: "Lon, chai thuỷ tinh, chai nhựa", src: "/samples/mixed-3.jpg" },
  { id: "plastic", title: "Đống chai nhựa", caption: "Hàng chục chai PET", src: "/samples/plastic-bottles.jpg" },
  { id: "glass", title: "Thùng vỏ chai bia", caption: "Chai thuỷ tinh", src: "/samples/glass-bottles.jpg" },
  { id: "cart", title: "Xe ve chai", caption: "Chai nhựa, bìa carton", src: "/samples/mixed-1.jpg" },
  { id: "carton", title: "Bìa carton ép kiện", caption: "Carton gấp dẹt", src: "/samples/cardboard.jpg" },
  { id: "metal", title: "Vựa phế liệu", caption: "Thau, nồi, vành xe, sắt", src: "/samples/scrap-metal.jpg" },
  { id: "ewaste", title: "Đống máy tính cũ", caption: "Màn hình, thùng máy", src: "/samples/e-waste.jpg" },
];

/** Tải ảnh mẫu thành data URL (để gửi lên AI / chạy model như ảnh chụp). */
export async function sampleDataUrl(s: SampleScene): Promise<string> {
  const blob = await (await fetch(s.src)).blob();
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(r.result as string);
    r.onerror = rej;
    r.readAsDataURL(blob);
  });
}

export function materialName(id: MaterialId) {
  return MATERIALS[id].short;
}
