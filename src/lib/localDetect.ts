import type { Detection } from "./detect";
import type { MaterialId } from "./materials";
// Vite tự quản lý runtime WASM (dev lẫn build) — không đặt trong public/.
import ortMjsUrl from "onnxruntime-web/ort-wasm-simd-threaded.mjs?url";
import ortWasmUrl from "onnxruntime-web/ort-wasm-simd-threaded.wasm?url";

/**
 * Nhận diện ve chai NGAY TRÊN ĐIỆN THOẠI bằng YOLO11n (ONNX, onnxruntime-web/WASM).
 * Dùng khi máy chủ chưa có khoá AI hoặc mất mạng. Model do ml/scripts/train_yolo.py huấn luyện,
 * xuất ra public/models/vechai-yolo.onnx + vechai-yolo.json (imgsz, tên lớp, ngưỡng).
 */
interface ModelMeta {
  imgsz: number;
  /** Tên lớp của model (bản 2: 6 nhóm giá — plastic, can, metal, paper, glass, ewaste). */
  names: string[];
  /** Nhóm của model -> loại phế liệu trong app (để tính giá). Thiếu thì dùng thẳng tên lớp. */
  material?: Record<string, MaterialId>;
  conf: number;
  iou: number;
  /** NMS không phân lớp: một vật chỉ được đếm một lần dù model phân vân giữa 2 lớp (vd. lon vs chai). */
  agnostic?: boolean;
  /** Ảnh "đông vật" (≥ denseT vật ở ngưỡng thường) → đếm lại ở ngưỡng thấp hơn vì vật nhỏ, bị che. */
  denseConf?: number;
  denseT?: number;
  /** Ngưỡng RIÊNG theo lớp (cùng thứ tự `names`). Có thì: NMS ở nmsConf trước, rồi lọc box theo ngưỡng lớp của nó. */
  classConf?: number[];
  nmsConf?: number;
  version?: string;
  metrics?: Record<string, number>;
}

const BASE = "/models/vechai-yolo";
type Ort = typeof import("onnxruntime-web/wasm");
let loading: Promise<{ ort: Ort; session: import("onnxruntime-web").InferenceSession; meta: ModelMeta } | null> | null = null;

export function loadLocalModel() {
  if (!loading)
    loading = (async () => {
      try {
        const metaRes = await fetch(`${BASE}.json`);
        if (!metaRes.ok) return null;
        const meta = (await metaRes.json()) as ModelMeta;
        const ort = await import("onnxruntime-web/wasm");
        ort.env.wasm.wasmPaths = { mjs: ortMjsUrl, wasm: ortWasmUrl };
        ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
        const session = await ort.InferenceSession.create(`${BASE}.onnx`, { executionProviders: ["wasm"], graphOptimizationLevel: "all" });
        return { ort, session, meta };
      } catch (e) {
        console.warn("[localDetect] không tải được model:", e);
        return null;
      }
    })();
  return loading;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const im = new Image();
    im.onload = () => res(im);
    im.onerror = rej;
    im.src = src;
  });
}

const iou = (a: number[], b: number[]) => {
  const x1 = Math.max(a[0], b[0]),
    y1 = Math.max(a[1], b[1]),
    x2 = Math.min(a[2], b[2]),
    y2 = Math.min(a[3], b[3]);
  const inter = Math.max(0, x2 - x1) * Math.max(0, y2 - y1);
  return inter / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter + 1e-9);
};

/** Tối đa số vật trả về (đống rất lớn vẫn hiển thị gọn). */
const MAX_BOXES = 80;

export async function detectLocal(dataUrl: string): Promise<{ detections: Detection[]; ms: number } | null> {
  const m = await loadLocalModel();
  if (!m) return null;
  const { ort, session, meta } = m;
  const S = meta.imgsz;
  const t0 = performance.now();

  // Letterbox về S×S (nền xám 114 như lúc huấn luyện).
  const img = await loadImage(dataUrl);
  const W = img.naturalWidth,
    H = img.naturalHeight;
  const r = Math.min(S / W, S / H);
  const nw = Math.round(W * r),
    nh = Math.round(H * r);
  const dx = Math.floor((S - nw) / 2),
    dy = Math.floor((S - nh) / 2);
  const c = document.createElement("canvas");
  c.width = S;
  c.height = S;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "rgb(114,114,114)";
  ctx.fillRect(0, 0, S, S);
  ctx.drawImage(img, dx, dy, nw, nh);
  const px = ctx.getImageData(0, 0, S, S).data;
  const chw = new Float32Array(3 * S * S);
  for (let i = 0, p = 0; i < S * S; i++, p += 4) {
    chw[i] = px[p] / 255;
    chw[S * S + i] = px[p + 1] / 255;
    chw[2 * S * S + i] = px[p + 2] / 255;
  }

  const input = new ort.Tensor("float32", chw, [1, 3, S, S]);
  const out = await session.run({ [session.inputNames[0]]: input });
  const t = out[session.outputNames[0]];
  // YOLO11: [1, 4 + nc, N] — cx, cy, w, h (pixel đầu vào) rồi điểm từng lớp.
  const [, ch, N] = t.dims as number[];
  const nc = ch - 4;
  const d = t.data as Float32Array;

  const minConf = meta.classConf ? (meta.nmsConf ?? 0.05) : Math.min(meta.conf, meta.denseConf ?? meta.conf);
  const cand: { cls: number; score: number; box: number[] }[] = [];
  for (let j = 0; j < N; j++) {
    let best = 0,
      cls = -1;
    for (let k = 0; k < nc; k++) {
      const s = d[(4 + k) * N + j];
      if (s > best) {
        best = s;
        cls = k;
      }
    }
    if (best < minConf) continue;
    const cx = d[j],
      cy = d[N + j],
      w = d[2 * N + j],
      h = d[3 * N + j];
    cand.push({ cls, score: best, box: [cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2] });
  }
  cand.sort((a, b) => b.score - a.score);
  const nmsAt = (conf: number, from: typeof cand = cand) => {
    const out: typeof cand = [];
    for (const b of from) {
      if (b.score < conf) break; // đã sắp xếp giảm dần
      if (!out.some((k) => (meta.agnostic || k.cls === b.cls) && iou(k.box, b.box) > meta.iou)) out.push(b);
    }
    return out;
  };
  /** NMS theo lớp, IoU 0.7 — như bước NMS mặc định của ultralytics lúc đo trên Python. */
  const classNms = (conf: number) => {
    const out: typeof cand = [];
    for (const b of cand) {
      if (b.score < conf) break;
      if (!out.some((k) => k.cls === b.cls && iou(k.box, b.box) > 0.7)) out.push(b);
    }
    return out;
  };
  // Tham số trong vechai-yolo.json được chọn bằng ml/scripts/count_select.py (chọn trên nửa A của val,
  // báo trên nửa B): YOLO11s 640px (A100) + ngưỡng theo lớp đếm đúng ±10% ở 90,5% ảnh, ảnh đống 74,4% (trước: 87,0% / 62,8% với YOLO11n).
  let kept: typeof cand;
  if (meta.classConf) {
    // Giống hệt count_perclass.py: NMS không phân lớp ở ngưỡng thấp, SAU ĐÓ mới lọc theo ngưỡng của từng lớp.
    const cc = meta.classConf;
    const lo = meta.nmsConf ?? 0.05;
    kept = nmsAt(lo, classNms(lo)).filter((b) => b.score >= (cc[b.cls] ?? meta.conf));
  } else {
    kept = nmsAt(meta.conf);
    if (meta.denseConf !== undefined && meta.denseT !== undefined && kept.length >= meta.denseT) kept = nmsAt(meta.denseConf);
  }

  // Đổi về toạ độ chuẩn hoá theo ảnh gốc.
  const norm = (b: number[]): [number, number, number, number] => {
    const x1 = Math.max(0, (b[0] - dx) / r / W),
      y1 = Math.max(0, (b[1] - dy) / r / H);
    const x2 = Math.min(1, (b[2] - dx) / r / W),
      y2 = Math.min(1, (b[3] - dy) / r / H);
    return [x1, y1, Math.max(0, x2 - x1), Math.max(0, y2 - y1)];
  };

  // Mỗi vật một khung (count 1) -> app đếm đúng từng vật trong đống.
  const detections: Detection[] = [];
  for (const k of kept.slice(0, MAX_BOXES)) {
    const name = meta.names[k.cls];
    const material = meta.material?.[name] ?? (name as MaterialId);
    if (!material) continue;
    detections.push({ material, count: 1, box: norm(k.box), confidence: k.score });
  }
  return { detections, ms: Math.round(performance.now() - t0) };
}
