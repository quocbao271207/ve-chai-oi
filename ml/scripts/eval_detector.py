"""Đánh giá độ chính xác ĐẾM của detector (API Claude và/hoặc model YOLO cục bộ).
Evaluate counting accuracy against YOLO-format ground truth.

Ground truth: mỗi ảnh có file nhãn YOLO (class cx cy w h), số box mỗi lớp = số vật thật.
  - images/xxx.jpg  ->  labels/xxx.txt   (quy ước ultralytics), hoặc cùng thư mục, hoặc --labels DIR.
Ảnh không có file nhãn bị bỏ qua (ảnh không có vật nào: tạo file .txt rỗng).

    # API đang chạy (npm run dev:api) – POST http://localhost:8787/api/detect
    python ml/scripts/eval_detector.py --images ml/datasets/hue_test/images
    # So sánh thêm model YOLO cục bộ
    python ml/scripts/eval_detector.py --images ml/datasets/hue_test/images --yolo-weights ml/runs/vechai/yolo11n/weights/best.pt
    # Chỉ YOLO
    python ml/scripts/eval_detector.py --images ... --yolo-weights best.pt --no-api

Kết quả: <out>/per_image.csv và <out>/summary.md
"""
from __future__ import annotations

import argparse
import base64
import csv
import io
import json
import sys
import time
import urllib.request
from collections import defaultdict
from pathlib import Path

from PIL import Image, ImageOps

from common import CLASSES, IMG_EXTS, ML_DIR, label_path_for

PRICES = {"pet": 132, "can": 420, "glass": 525, "carton": 1050, "paper": 4000,
          "hdpe": 420, "metal": 4000, "ewaste": 8000, "tetra": 0, "battery": 0}  # VND / vật
BUCKETS = [(1, 5), (6, 20), (21, 10**9)]  # nhóm theo số vật thật trong ảnh


def read_gt(lbl: Path) -> dict[str, int]:
    counts = defaultdict(int)
    for row in lbl.read_text(encoding="utf-8").split("\n"):
        p = row.split()
        if p:
            counts[CLASSES[int(float(p[0]))]] += 1
    return counts


def to_data_url(img: Path, max_side: int) -> str:
    with Image.open(img) as im:
        im = ImageOps.exif_transpose(im).convert("RGB")
        if max(im.size) > max_side:
            im.thumbnail((max_side, max_side))
        buf = io.BytesIO()
        im.save(buf, "JPEG", quality=85)
    return "data:image/jpeg;base64," + base64.b64encode(buf.getvalue()).decode()


def predict_api(img: Path, url: str, max_side: int, timeout: int) -> dict[str, int]:
    body = json.dumps({"image": to_data_url(img, max_side)}).encode()
    for attempt in range(2):
        try:
            req = urllib.request.Request(url, data=body, headers={"Content-Type": "application/json"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                res = json.loads(r.read())
            break
        except Exception as e:  # noqa: BLE001
            if attempt:
                raise RuntimeError(f"API lỗi với {img.name}: {e}") from e
            time.sleep(3)
    counts = defaultdict(int)
    for d in res.get("detections", []):
        if d.get("material") in PRICES:
            counts[d["material"]] += int(d.get("count", 0))
        else:
            print(f"[cảnh báo] material lạ: {d.get('material')}", file=sys.stderr)
    return counts


class YoloCounter:
    def __init__(self, weights: str, conf: float, imgsz: int):
        from ultralytics import YOLO

        self.model, self.conf, self.imgsz = YOLO(weights), conf, imgsz
        # map tên lớp của model -> tên lớp của mình (model train trên data.yaml thì trùng tên)
        self.names = {i: n for i, n in self.model.names.items() if n in PRICES}

    def __call__(self, img: Path) -> dict[str, int]:
        r = self.model.predict(str(img), conf=self.conf, imgsz=self.imgsz, max_det=500, verbose=False)[0]
        counts = defaultdict(int)
        for c in r.boxes.cls.tolist():
            if int(c) in self.names:
                counts[self.names[int(c)]] += 1
        return counts


def value(counts: dict[str, int]) -> int:
    return sum(PRICES[k] * v for k, v in counts.items())


def summarize(rows: list[dict], method: str, tol: float) -> list[str]:
    rs = [r for r in rows if r["method"] == method]
    n = len(rs)
    if not n:
        return []
    out = [f"## {method}  (n = {n} ảnh)", "", "| Lớp | GT TB/ảnh | MAE | Bias (pred-gt) |", "|---|---|---|---|"]
    for c in CLASSES:
        gt = [r[f"gt_{c}"] for r in rs]
        pr = [r[f"pred_{c}"] for r in rs]
        mae = sum(abs(p - g) for p, g in zip(pr, gt)) / n
        bias = sum(p - g for p, g in zip(pr, gt)) / n
        out.append(f"| {c} | {sum(gt) / n:.2f} | {mae:.2f} | {bias:+.2f} |")

    def block(sub: list[dict], label: str) -> str:
        if not sub:
            return f"| {label} | 0 | – | – | – | – | – |"
        k = len(sub)
        cnt_mae = sum(abs(r["pred_total"] - r["gt_total"]) for r in sub) / k
        pos = [r for r in sub if r["gt_total"] > 0]
        cnt_mape = 100 * sum(abs(r["pred_total"] - r["gt_total"]) / r["gt_total"] for r in pos) / max(len(pos), 1)
        val_mae = sum(abs(r["pred_value"] - r["gt_value"]) for r in sub) / k
        vpos = [r for r in sub if r["gt_value"] > 0]
        val_mape = 100 * sum(abs(r["value_err_pct"]) for r in vpos) / max(len(vpos), 1)
        within = 100 * sum(r["within_tol"] for r in sub) / k
        return f"| {label} | {k} | {cnt_mae:.2f} | {cnt_mape:.1f}% | {val_mae:,.0f} | {val_mape:.1f}% | {within:.1f}% |"

    out += ["", f"| Nhóm | Ảnh | MAE tổng số vật | MAPE tổng số vật | MAE giá trị (VND) | MAPE giá trị | Trong ±{tol:.0f}% giá trị |",
            "|---|---|---|---|---|---|---|", block(rs, "Tất cả")]
    for lo, hi in BUCKETS:
        out.append(block([r for r in rs if lo <= r["gt_total"] <= hi], f"{lo}–{hi if hi < 10**9 else '∞'} vật"))
    lat = [r["latency_s"] for r in rs]
    out += ["", f"Thời gian trung bình / ảnh: {sum(lat) / n:.2f}s", ""]
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--images", type=Path, required=True)
    ap.add_argument("--labels", type=Path, default=None, help="thư mục nhãn (mặc định: suy từ images/ -> labels/)")
    ap.add_argument("--api", default="http://localhost:8787/api/detect")
    ap.add_argument("--no-api", action="store_true", help="không gọi API (chỉ chạy YOLO)")
    ap.add_argument("--yolo-weights", default=None)
    ap.add_argument("--conf", type=float, default=0.25, help="ngưỡng confidence YOLO")
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--max-side", type=int, default=1600, help="thu nhỏ ảnh trước khi gửi API (server giới hạn 12 MB)")
    ap.add_argument("--timeout", type=int, default=120)
    ap.add_argument("--tol", type=float, default=10.0, help="ngưỡng %% sai số giá trị đống")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--out", type=Path, default=ML_DIR / "runs" / "eval" / time.strftime("%Y%m%d-%H%M%S"))
    args = ap.parse_args()

    methods = {}
    if not args.no_api:
        methods["api"] = lambda p: predict_api(p, args.api, args.max_side, args.timeout)
    if args.yolo_weights:
        methods["yolo"] = YoloCounter(args.yolo_weights, args.conf, args.imgsz)
    if not methods:
        ap.error("Không có phương pháp nào: bỏ --no-api hoặc thêm --yolo-weights")

    imgs = sorted(p for p in args.images.rglob("*") if p.suffix.lower() in IMG_EXTS)
    if args.limit:
        imgs = imgs[: args.limit]
    rows = []
    for i, img in enumerate(imgs, 1):
        lbl = (args.labels / f"{img.stem}.txt") if args.labels else label_path_for(img)
        if not lbl.exists():
            continue
        gt = read_gt(lbl)
        for name, fn in methods.items():
            t0 = time.time()
            try:
                pred = fn(img)
            except Exception as e:  # noqa: BLE001
                print(f"\n[lỗi] {name} {img.name}: {e}", file=sys.stderr)
                continue
            gv, pv = value(gt), value(pred)
            err = 100 * (pv - gv) / gv if gv else (0.0 if pv == 0 else float("inf"))
            row = {"image": img.name, "method": name, "latency_s": round(time.time() - t0, 2)}
            row.update({f"gt_{c}": gt.get(c, 0) for c in CLASSES})
            row.update({f"pred_{c}": pred.get(c, 0) for c in CLASSES})
            row.update(gt_total=sum(gt.values()), pred_total=sum(pred.values()), gt_value=gv, pred_value=pv,
                       value_err_pct=round(err, 2), within_tol=int(abs(err) <= args.tol))
            rows.append(row)
        print(f"\r{i}/{len(imgs)}", end="", flush=True)
    print()
    if not rows:
        sys.exit("Không có ảnh nào có nhãn ground truth.")

    args.out.mkdir(parents=True, exist_ok=True)
    with open(args.out / "per_image.csv", "w", newline="", encoding="utf-8-sig") as f:
        w = csv.DictWriter(f, fieldnames=list(rows[0]))
        w.writeheader()
        w.writerows(rows)
    md = [f"# Đánh giá đếm ve chai – {time.strftime('%Y-%m-%d %H:%M')}", "",
          f"Ảnh: `{args.images}` · Giá (VND/vật): {PRICES}", ""]
    for name in methods:
        md += summarize(rows, name, args.tol)
    (args.out / "summary.md").write_text("\n".join(md), encoding="utf-8")
    print("\n".join(md))
    print(f"\nĐã ghi {args.out / 'per_image.csv'} và {args.out / 'summary.md'}")


if __name__ == "__main__":
    main()
