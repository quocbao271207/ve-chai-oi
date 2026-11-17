"""Gộp 10 lớp chi tiết thành 6 NHÓM GIÁ mà ve chai thật sự phân loại, đồng thời lọc nhãn bẩn.

    python ml/scripts/make_groups.py            # ml/datasets/yolo -> ml/datasets/yolo6

Nhóm (cùng cách cân, giá gần nhau, nhìn dễ lẫn -> gộp để model bớt nhầm):
  0 plastic  ← pet + hdpe       (chai nhựa 6–7k/kg; PET/HDPE nhầm nhau 15%)
  1 can      ← can              (lon nhôm ~30k/kg, giá cao nhất -> tách riêng)
  2 metal    ← metal            (sắt, nồi chảo ~8k/kg)
  3 paper    ← carton + paper   (giấy, bìa 3,5–4k/kg)
  4 glass    ← glass
  5 ewaste   ← ewaste
Bỏ khỏi model: tetra (ve chai không mua; chỉ 103 box, hay bị nhầm thành lon) và battery
(24 box, nhãn sai nhiều) -> app vẫn cho chọn tay hai loại này.

Lọc nhãn bẩn:
  - Ảnh Open Images thuộc lớp "Telephone" (đa số là bốt điện thoại công cộng) -> bỏ cả ảnh.
  - Ảnh có nhãn pin -> bỏ cả ảnh (khung pin sai nhiều; giữ lại sẽ dạy model sai).
  - Box tí hon (< ~6 px ở 416) -> bỏ.
  - Box cùng nhóm trùng nhau (IoU > 0.7) -> giữ box lớn hơn.
Ảnh được tạo hard link (không tốn thêm đĩa).
"""
from __future__ import annotations

import argparse
import csv
import os
import shutil
from collections import Counter
from pathlib import Path

from common import ML_DIR

GROUPS = ["plastic", "can", "metal", "paper", "glass", "ewaste"]
# id cũ: pet0 can1 glass2 carton3 paper4 hdpe5 metal6 ewaste7 tetra8 battery9
OLD2NEW = {0: 0, 5: 0, 1: 1, 6: 2, 3: 3, 4: 3, 2: 4, 7: 5}
BATTERY = 9


def iou(a, b):
    ix = max(0.0, min(a[2], b[2]) - max(a[0], b[0]))
    iy = max(0.0, min(a[3], b[3]) - max(a[1], b[1]))
    inter = ix * iy
    return inter / ((a[2] - a[0]) * (a[3] - a[1]) + (b[2] - b[0]) * (b[3] - b[1]) - inter + 1e-12)


def telephone_ids(raw: Path) -> set[str]:
    mids = set()
    with open(raw / "oidv7-class-descriptions-boxable.csv", encoding="utf-8") as f:
        for mid, name in csv.reader(f):
            if name == "Telephone":
                mids.add(mid)
    ids = set()
    for split in ("validation", "test"):
        p = raw / f"{split}-annotations-bbox.csv"
        if p.exists():
            with open(p, encoding="utf-8") as f:
                for row in csv.DictReader(f):
                    if row["LabelName"] in mids:
                        ids.add(row["ImageID"])
    return ids


def link(src: Path, dst: Path):
    dst.parent.mkdir(parents=True, exist_ok=True)
    if dst.exists():
        return
    try:
        os.link(src, dst)
    except OSError:
        shutil.copy2(src, dst)


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", type=Path, default=ML_DIR / "datasets" / "yolo")
    ap.add_argument("--out", type=Path, default=ML_DIR / "datasets" / "yolo6")
    ap.add_argument("--min-area", type=float, default=0.00025)
    ap.add_argument("--min-side", type=float, default=0.012)
    ap.add_argument("--dup-iou", type=float, default=0.7)
    args = ap.parse_args()

    tel = {f"oi_{i}" for i in telephone_ids(ML_DIR / "datasets" / "raw" / "openimages")}
    st = Counter()
    boxes_out = {s: Counter() for s in ("train", "val")}
    for split in ("train", "val"):
        for img in sorted((args.src / "images" / split).glob("*.jpg")):
            stem = img.stem
            if stem.startswith("pile_"):
                continue
            if stem in tel:
                st["bỏ ảnh: bốt/điện thoại OI"] += 1
                continue
            lp = args.src / "labels" / split / f"{stem}.txt"
            rows = []
            if lp.exists():
                for ln in lp.read_text(encoding="utf-8").splitlines():
                    p = ln.split()
                    if len(p) == 5:
                        rows.append((int(p[0]), *map(float, p[1:])))
            if any(r[0] == BATTERY for r in rows):
                st["bỏ ảnh: có nhãn pin"] += 1
                continue
            kept = []
            for c, cx, cy, w, h in rows:
                if c not in OLD2NEW:
                    st["bỏ box: hộp sữa"] += 1
                    continue
                if w * h < args.min_area and min(w, h) < args.min_side:
                    st["bỏ box: tí hon"] += 1
                    continue
                kept.append((OLD2NEW[c], cx, cy, w, h))
            kept.sort(key=lambda r: -r[3] * r[4])
            final = []
            for r in kept:
                b = (r[1] - r[3] / 2, r[2] - r[4] / 2, r[1] + r[3] / 2, r[2] + r[4] / 2)
                if any(f[0] == r[0] and iou(b, (f[1] - f[3] / 2, f[2] - f[4] / 2, f[1] + f[3] / 2, f[2] + f[4] / 2)) > args.dup_iou for f in final):
                    st["bỏ box: trùng"] += 1
                    continue
                final.append(r)
            link(img, args.out / "images" / split / img.name)
            out = args.out / "labels" / split / f"{stem}.txt"
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text("".join(f"{c} {cx:.6f} {cy:.6f} {w:.6f} {h:.6f}\n" for c, cx, cy, w, h in final), encoding="utf-8")
            boxes_out[split].update(GROUPS[r[0]] for r in final)
            st[f"ảnh {split}"] += 1
    for k, v in st.items():
        print(f"{k:28s} {v:6d}")
    print(f"{'nhóm':10s} {'train':>7s} {'val':>6s}")
    for g in GROUPS:
        print(f"{g:10s} {boxes_out['train'][g]:7d} {boxes_out['val'][g]:6d}")


if __name__ == "__main__":
    main()
