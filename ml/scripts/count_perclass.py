"""Ngưỡng tin cậy RIÊNG theo nhóm vật liệu (6 lớp) — chọn trên nửa A bằng coordinate descent, báo nửa B.
    python ml/scripts/count_perclass.py runs/countlab/vechai6_c640_e3.json
"""
from __future__ import annotations

import json
import sys

import numpy as np

from count_lab import half_of, nms, score, subset_of

GRID = np.arange(0.05, 0.61, 0.05).round(2)


def prep(rows: list[dict]) -> list[tuple[np.ndarray, np.ndarray]]:
    """Mỗi ảnh: NMS không phân lớp một lần ở ngưỡng thấp nhất → (scores, cls) của box còn lại theo thứ tự điểm."""
    out = []
    for r in rows:
        if not r["scores"]:
            out.append((np.zeros(0), np.zeros(0, int)))
            continue
        s, b, c = np.array(r["scores"]), np.array(r["boxes"]), np.array(r["cls"])
        m = s >= GRID[0]
        k = nms(b[m], s[m], c[m], 0.45, True)
        out.append((s[m][k], c[m][k]))
    return out


def count(sc: tuple[np.ndarray, np.ndarray], th: np.ndarray) -> int:
    s, c = sc
    return int((s >= th[c]).sum()) if s.size else 0


def main() -> None:
    rows = [r for r in json.loads(open(sys.argv[1]).read())["rows"] if sum(r["gt"].values()) > 0]
    n = [sum(r["gt"].values()) for r in rows]
    h = [half_of(r["stem"]) for r in rows]
    sub = [subset_of(r["stem"], x) for r, x in zip(rows, n)]
    P = prep(rows)

    def acc(th: np.ndarray, half: str, s: str = "ALL") -> float:
        return score([(g, count(p, th)) for g, p, hh, ss in zip(n, P, h, sub) if hh == half and (s == "ALL" or ss == s)])

    # khởi đầu: ngưỡng chung tốt nhất trên A
    best_u = max(GRID, key=lambda t: acc(np.full(6, t), "A"))
    th = np.full(6, best_u)
    cur = acc(th, "A")
    for _ in range(4):
        changed = False
        for c in range(6):
            for t in GRID:
                cand = th.copy()
                cand[c] = t
                a = acc(cand, "A")
                if a > cur + 1e-9:
                    cur, th, changed = a, cand, True
        if not changed:
            break
    names = ["plastic", "can", "metal", "paper", "glass", "ewaste"]
    print("ngưỡng chung", best_u, "→ A", round(acc(np.full(6, best_u), "A"), 1), "B", {s: round(acc(np.full(6, best_u), "B", s), 1) for s in ("real_1-4", "real_5+", "pile", "ALL")})
    print("theo lớp", dict(zip(names, th.tolist())), "→ A", round(cur, 1), "B", {s: round(acc(th, "B", s), 1) for s in ("real_1-4", "real_5+", "pile", "ALL")})


if __name__ == "__main__":
    main()
