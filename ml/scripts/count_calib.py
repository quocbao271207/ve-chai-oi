"""Hiệu chỉnh SỐ ĐẾM bằng stacking: từ các box model thấy ở nhiều ngưỡng → dự đoán số vật thật.

    python ml/scripts/count_calib.py runs/countlab/app_onnx416.json [--export public/models/vechai-count.json]

Đặc trưng mỗi ảnh (sau NMS không phân lớp, IoU 0.45):
  n@t với t ∈ {0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5}, điểm tin cậy trung bình top-k, diện tích box trung vị.
Mô hình: hồi quy ridge trên log1p(số đếm) — nhỏ, chuyển sang JS chỉ vài dòng.
Đánh giá: kiểm định chéo 2 nửa của val (học nửa A → đo nửa B và ngược lại), KHÔNG học trên ảnh train
(model đã thấy ảnh train nên dự đoán ở đó lạc quan hơn thực tế).
"""
from __future__ import annotations

import argparse
import json
from pathlib import Path

import numpy as np

from count_lab import half_of, nms, subset_of

TH = [0.05, 0.1, 0.15, 0.2, 0.3, 0.4, 0.5]
IOU = 0.45


def features(row: dict) -> list[float]:
    s = np.array(row["scores"]) if row["scores"] else np.zeros(0)
    if s.size:
        b = np.array(row["boxes"])
        c = np.array(row["cls"])
        keep = nms(b, s, c, IOU, True)
        s, b = s[keep], b[keep]
    ns = [float((s >= t).sum()) for t in TH]
    top = np.sort(s)[::-1][:10] if s.size else np.zeros(1)
    area = ((b[:, 2] - b[:, 0]) * (b[:, 3] - b[:, 1])) if s.size else np.zeros(1)
    W = max(1.0, float(b[:, 2].max())) if s.size else 1.0
    H = max(1.0, float(b[:, 3].max())) if s.size else 1.0
    med_area = float(np.median(area[s >= 0.1])) / (W * H) if s.size and (s >= 0.1).any() else 0.0
    return [np.log1p(n) for n in ns] + [float(top.mean()), float(np.sqrt(med_area))]


def fit(X: np.ndarray, y: np.ndarray, lam: float) -> tuple[np.ndarray, np.ndarray, np.ndarray]:
    mu, sd = X.mean(0), X.std(0) + 1e-6
    Z = np.c_[np.ones(len(X)), (X - mu) / sd]
    R = lam * np.eye(Z.shape[1])
    R[0, 0] = 0
    w = np.linalg.solve(Z.T @ Z + R, Z.T @ y)
    return w, mu, sd


def predict(X: np.ndarray, w: np.ndarray, mu: np.ndarray, sd: np.ndarray) -> np.ndarray:
    Z = np.c_[np.ones(len(X)), (X - mu) / sd]
    return np.maximum(0, np.round(np.expm1(Z @ w)))


def ok(g: int, q: float) -> bool:
    return abs(g - q) <= max(1, round(0.1 * g))


def baseline(row: dict) -> int:
    f = features(row)
    n15 = round(np.expm1(f[2]))
    return round(np.expm1(f[1])) if n15 >= 3 else n15  # cấu hình hậu xử lý đang dùng trong app


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("file")
    ap.add_argument("--export", default="")
    args = ap.parse_args()
    d = json.loads(Path(args.file).read_text())
    rows = [r for r in d["rows"] if sum(r["gt"].values()) > 0]
    X = np.array([features(r) for r in rows])
    y = np.array([sum(r["gt"].values()) for r in rows], float)
    sub = np.array([subset_of(r["stem"], int(n)) for r, n in zip(rows, y)])
    half = np.array([half_of(r["stem"]) for r in rows])
    base = np.array([baseline(r) for r in rows])

    def report(pred: np.ndarray, mask: np.ndarray) -> dict[str, str]:
        out = {}
        for s in ("real_1-4", "real_5+", "pile", "ALL"):
            m = mask & ((sub == s) if s != "ALL" else True)
            out[s] = f"{100 * np.mean([ok(int(g), q) for g, q in zip(y[m], pred[m])]):.1f}% (n={int(m.sum())})"
        return out

    best = None
    for lam in (0.1, 1, 3, 10, 30, 100):
        pred = np.zeros(len(y))
        for a, b in (("A", "B"), ("B", "A")):
            w, mu, sd = fit(X[half == a], np.log1p(y[half == a]), lam)
            pred[half == b] = predict(X[half == b], w, mu, sd)
        acc = np.mean([ok(int(g), q) for g, q in zip(y, pred)])
        if best is None or acc > best[0]:
            best = (acc, lam, pred)
    acc, lam, pred = best
    # Kết hợp an toàn: ảnh model thấy ít vật (n@0.15 ≤ 2) giữ nguyên đếm trực tiếp (nhóm 1–4 vốn đã ~92%).
    n15 = np.round(np.expm1(X[:, 2]))
    hybrid = np.where(n15 <= 2, base, pred)
    allm = np.ones(len(y), bool)
    res = {
        "lambda": lam,
        "baseline (app post-processing)": report(base, allm),
        "ridge stacking (2-fold CV)": report(pred, allm),
        "hybrid: direct if ≤2 seen, else ridge (2-fold CV)": report(hybrid, allm),
    }
    print(json.dumps(res, ensure_ascii=False, indent=2))
    if args.export:
        w, mu, sd = fit(X, np.log1p(y), lam)
        Path(args.export).write_text(
            json.dumps(
                {
                    "about": "Hiệu chỉnh số đếm (count_calib.py): log1p(count) = w0 + Σ w_i·(x_i−mu_i)/sd_i; dùng khi model thấy ≥3 vật ở conf 0.15",
                    "thresholds": TH,
                    "iou": IOU,
                    "features": [f"log1p_n@{t}" for t in TH] + ["mean_top10_score", "sqrt_median_area_frac"],
                    "w": w.round(6).tolist(),
                    "mu": mu.round(6).tolist(),
                    "sd": sd.round(6).tolist(),
                    "minSeen": 3,
                    "cv": res,
                },
                ensure_ascii=False,
                indent=2,
            ),
            encoding="utf-8",
        )
        print(f"Đã ghi {args.export}")


if __name__ == "__main__":
    main()
