"""Thử thêm luật hậu xử lý cho ảnh đông vật (chọn trên nửa A, báo nửa B):
  - containment: bỏ box mà ≥ C phần diện tích nằm trong một box điểm cao hơn (mảnh của cùng vật)
  - min_area: bỏ box nhỏ hơn A × diện tích ảnh (rác nhiễu)
    python ml/scripts/count_post.py runs/countlab/e3_onnx.json
"""
from __future__ import annotations

import json
import sys

import numpy as np

from count_lab import half_of, nms, score, subset_of


def count(row: dict, conf: float, dconf: float, dT: int, contain: float, min_area: float) -> int:
    if not row["scores"]:
        return 0
    s0 = np.array(row["scores"])
    b0 = np.array(row["boxes"])
    c0 = np.array(row["cls"])
    W = max(1.0, b0[:, 2].max())
    H = max(1.0, b0[:, 3].max())

    def at(t: float) -> int:
        m = s0 >= t
        if not m.any():
            return 0
        s, b, c = s0[m], b0[m], c0[m]
        k = nms(b, s, c, 0.45, True)
        s, b = s[k], b[k]
        area = (b[:, 2] - b[:, 0]).clip(0) * (b[:, 3] - b[:, 1]).clip(0)
        keep = area >= min_area * W * H
        if contain < 1:
            for i in range(len(b)):  # đã sắp theo điểm giảm dần (nms trả theo thứ tự đó)
                if not keep[i]:
                    continue
                for j in range(i):
                    if not keep[j]:
                        continue
                    ix = max(0, min(b[i, 2], b[j, 2]) - max(b[i, 0], b[j, 0])) * max(0, min(b[i, 3], b[j, 3]) - max(b[i, 1], b[j, 1]))
                    if ix >= contain * area[i]:
                        keep[i] = False
                        break
        return int(keep.sum())

    q = at(conf)
    return at(dconf) if q >= dT else q


def main() -> None:
    rows = [r for r in json.loads(open(sys.argv[1]).read())["rows"] if sum(r["gt"].values()) > 0]
    n = [sum(r["gt"].values()) for r in rows]
    sub = [subset_of(r["stem"], x) for r, x in zip(rows, n)]
    half = [half_of(r["stem"]) for r in rows]
    grid = [(cf, d, t, ct, ma) for cf in (0.15, 0.2) for d in (0.1, 0.15) for t in (3, 6) for ct in (1.0, 0.9, 0.8, 0.7) for ma in (0.0, 0.0005, 0.002)]
    best = None
    for g in grid:
        q = [count(r, *g) for r in rows]
        a = score([(x, y) for x, y, h in zip(n, q, half) if h == "A"])
        if best is None or a > best[0]:
            best = (a, g, q)
    _, g, q = best
    base = [count(r, 0.15, 0.10, 3, 1.0, 0.0) for r in rows]
    for name, Q in (("app (hiện tại)", base), (f"tốt nhất trên A {g}", q)):
        out = {s: round(score([(x, y) for x, y, h, ss in zip(n, Q, half, sub) if h == "B" and (s == "ALL" or ss == s)]), 1) for s in ("real_1-4", "real_5+", "pile", "ALL")}
        print(name, "→ nửa B", out)


if __name__ == "__main__":
    main()
