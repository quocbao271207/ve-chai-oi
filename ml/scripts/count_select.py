"""Chọn checkpoint + ngưỡng hậu xử lý CHỈ trên nửa A của val, báo kết quả trên nửa B (chưa nhìn thấy).
    python ml/scripts/count_select.py runs/countlab/vechai6_c512_e*.json runs/countlab/e3_onnx.json
In bảng mọi ứng viên + dòng CHỌN; ghi tham số tốt nhất ra runs/countlab/selected.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np

from count_lab import counts, half_of, score, subset_of

GRID = [
    (c, d, t)
    for c in np.arange(0.1, 0.36, 0.05).round(2)
    for d in np.arange(0.05, 0.36, 0.05).round(2)
    if d <= c
    for t in (3, 4, 5, 6, 8, 99)
]


def main() -> None:
    files = sys.argv[1:]
    cands = []
    for f in files:
        rows = [r for r in json.loads(Path(f).read_text())["rows"] if sum(r["gt"].values()) > 0]
        n = [sum(r["gt"].values()) for r in rows]
        h = [half_of(r["stem"]) for r in rows]
        sub = [subset_of(r["stem"], x) for r, x in zip(rows, n)]
        cache: dict[float, list[int]] = {}

        def at(t: float) -> list[int]:
            if t not in cache:
                cache[t] = [counts(r, t, 0.45, True) for r in rows]
            return cache[t]

        best = None
        for c, d, t in GRID:
            q = [y if x < t else z for x, y, z in zip(at(c), at(c), at(d))]
            a = score([(g, p) for g, p, hh in zip(n, q, h) if hh == "A"])
            if best is None or a > best[0]:
                best = (a, (c, d, t), q)
        a, prm, q = best
        b = {s: round(score([(g, p) for g, p, hh, ss in zip(n, q, h, sub) if hh == "B" and (s == "ALL" or ss == s)]), 1) for s in ("real_1-4", "real_5+", "pile", "ALL")}
        cands.append((a, Path(f).stem, prm, b))
        print(f"{Path(f).stem:22s} A={a:5.1f}  params(conf,dense_conf,dense_T)={prm}  → B {b}")
    a, name, prm, b = max(cands, key=lambda x: x[0])
    print(f"\nCHỌN (theo nửa A): {name} {prm} → nửa B (chưa nhìn thấy): {b}")
    Path(__file__).parents[1].joinpath("runs/countlab/selected.json").write_text(
        json.dumps({"model": name, "conf": prm[0], "denseConf": prm[1], "denseT": prm[2], "iou": 0.45, "agnostic": True, "half_A_ALL": round(a, 1), "half_B": b}, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
