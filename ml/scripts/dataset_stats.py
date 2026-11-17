"""Thống kê dataset YOLO: số ảnh, số box theo lớp và theo nguồn (tiền tố tên file).

    python ml/scripts/dataset_stats.py [--root ml/datasets/yolo]
"""
from __future__ import annotations

import argparse
from collections import Counter, defaultdict
from pathlib import Path

from common import CLASSES, ML_DIR


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--root", type=Path, default=ML_DIR / "datasets" / "yolo")
    args = ap.parse_args()
    for split in ("train", "val"):
        imgs = Counter()
        boxes = defaultdict(Counter)
        for f in (args.root / "labels" / split).glob("*.txt"):
            src = f.name.split("_", 1)[0]
            imgs[src] += 1
            for r in f.read_text(encoding="utf-8").splitlines():
                if r.strip():
                    boxes[src][CLASSES[int(r.split()[0])]] += 1
        total = Counter()
        for c in boxes.values():
            total.update(c)
        print(f"\n[{split}] ảnh: {sum(imgs.values())} {dict(imgs)}")
        print(f"{'lớp':8s} " + " ".join(f"{s:>6s}" for s in sorted(boxes)) + "   tổng")
        for c in CLASSES:
            print(f"{c:8s} " + " ".join(f"{boxes[s][c]:6d}" for s in sorted(boxes)) + f" {total[c]:6d}")


if __name__ == "__main__":
    main()
