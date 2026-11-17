"""Bỏ box nằm gần trọn trong một box CÙNG LỚP lớn hơn (vd. nắp thùng carton gán nhãn riêng) -> tránh đếm thừa.

    python ml/scripts/dedupe_nested.py --labels ml/datasets/yolo/labels --prefix gb_ --thr 0.85
"""
from __future__ import annotations

import argparse
from pathlib import Path

from common import ML_DIR


def inside(a, b) -> float:
    """Tỉ lệ diện tích box a nằm trong box b (xyxy)."""
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    area = (a[2] - a[0]) * (a[3] - a[1])
    return ix * iy / area if area > 0 else 0.0


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--labels", type=Path, default=ML_DIR / "datasets" / "yolo" / "labels")
    ap.add_argument("--prefix", default="")
    ap.add_argument("--thr", type=float, default=0.85)
    args = ap.parse_args()
    files = removed = 0
    for f in args.labels.rglob(f"{args.prefix}*.txt"):
        rows = [r.split() for r in f.read_text(encoding="utf-8").splitlines() if r.strip()]
        boxes = []
        for r in rows:
            c, cx, cy, w, h = int(r[0]), *map(float, r[1:5])
            boxes.append((c, (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2), w * h, r))
        keep = []
        for i, (c, b, area, r) in enumerate(boxes):
            nested = any(j != i and c2 == c and area2 > area * 1.5 and inside(b, b2) >= args.thr for j, (c2, b2, area2, _) in enumerate(boxes))
            if nested:
                removed += 1
            else:
                keep.append(" ".join(r))
        if len(keep) != len(boxes):
            files += 1
            f.write_text("\n".join(keep) + ("\n" if keep else ""), encoding="utf-8")
    print(f"Đã bỏ {removed} box lồng nhau trong {files} file.")


if __name__ == "__main__":
    main()
