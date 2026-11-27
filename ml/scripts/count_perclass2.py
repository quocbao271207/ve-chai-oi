"""Mở rộng count_perclass.py: + IoU của NMS không phân lớp + hệ số hạ ngưỡng cho ảnh đông vật.
Mọi tham số chọn trên nửa A (coordinate descent), báo nửa B.
    python ml/scripts/count_perclass2.py runs/countlab/vechai6_c640_e7.json
"""
from __future__ import annotations

import json
import sys

import numpy as np

from count_lab import half_of, nms, score, subset_of

GRID = np.arange(0.05, 0.61, 0.05).round(2)


def prep(rows: list[dict], iou: float) -> list[tuple[np.ndarray, np.ndarray]]:
    out = []
    for r in rows:
        if not r["scores"]:
            out.append((np.zeros(0), np.zeros(0, int)))
            continue
        s, b, c = np.array(r["scores"]), np.array(r["boxes"]), np.array(r["cls"])
        m = s >= 0.05
        k = nms(b[m], s[m], c[m], iou, True)
        out.append((s[m][k], c[m][k]))
    return out


def count(sc, th: np.ndarray, dense_t: int, f: float) -> int:
    s, c = sc
    if not s.size:
        return 0
    q = int((s >= th[c]).sum())
    return int((s >= th[c] * f).sum()) if q >= dense_t else q


def main() -> None:
    rows = [r for r in json.loads(open(sys.argv[1]).read())["rows"] if sum(r["gt"].values()) > 0]
    n = [sum(r["gt"].values()) for r in rows]
    h = [half_of(r["stem"]) for r in rows]
    sub = [subset_of(r["stem"], x) for r, x in zip(rows, n)]
    best = None
    for iou in (0.35, 0.45, 0.55):
        P = prep(rows, iou)

        def acc(th, dt, f, half="A", s="ALL"):
            return score([(g, count(p, th, dt, f)) for g, p, hh, ss in zip(n, P, h, sub) if hh == half and (s == "ALL" or ss == s)])

        th = np.full(6, max(GRID, key=lambda t: acc(np.full(6, t), 99, 1.0)))
        dt, f = 99, 1.0
        cur = acc(th, dt, f)
        for _ in range(4):
            changed = False
            for c in range(6):
                for t in GRID:
                    cand = th.copy()
                    cand[c] = t
                    a = acc(cand, dt, f)
                    if a > cur + 1e-9:
                        cur, th, changed = a, cand, True
            for d in (3, 5, 8, 12, 99):
                for ff in (0.5, 0.67, 0.8, 1.0, 1.25):
                    a = acc(th, d, ff)
                    if a > cur + 1e-9:
                        cur, dt, f, changed = a, d, ff, True
            if not changed:
                break
        res = {s: round(acc(th, dt, f, "B", s), 1) for s in ("real_1-4", "real_5+", "pile", "ALL")}
        print(f"iou={iou} th={th.tolist()} dense_T={dt} f={f} → A {cur:.1f} B {res}")
        if best is None or cur > best[0]:
            best = (cur, iou, th.tolist(), dt, f, res)
    print("CHỌN theo A:", best)


if __name__ == "__main__":
    main()
