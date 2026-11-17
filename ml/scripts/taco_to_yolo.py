"""Chuyển TACO (COCO JSON) sang YOLO với 10 lớp của Ve Chai Ơi.  TACO COCO -> YOLO.

- Ánh xạ category theo class_map.yaml (mục `taco`); category = null bị bỏ qua.
- Ảnh không còn nhãn nào: mặc định vẫn giữ làm ảnh nền (background) với tỉ lệ --keep-empty.
- Ảnh được lưu lại đã xoay theo EXIF và bỏ metadata (GPS), cạnh dài tối đa --max-side.
- Chia train/val cố định theo hash tên file.

    python ml/scripts/taco_to_yolo.py --taco ml/datasets/taco --out ml/datasets/yolo
"""
from __future__ import annotations

import argparse
import json
import random
from collections import Counter, defaultdict
from pathlib import Path

from PIL import Image, ImageOps

from common import CLASSES, ML_DIR, load_class_map, split_of


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--taco", type=Path, default=ML_DIR / "datasets" / "taco", help="thư mục chứa annotations.json + batch_*/")
    ap.add_argument("--ann", nargs="+", default=["annotations.json"], help="file annotations (vd thêm annotations_unofficial.json)")
    ap.add_argument("--out", type=Path, default=ML_DIR / "datasets" / "yolo")
    ap.add_argument("--val-frac", type=float, default=0.15)
    ap.add_argument("--max-side", type=int, default=1280, help="0 = giữ nguyên kích thước")
    ap.add_argument("--keep-empty", type=float, default=0.1, help="tỉ lệ ảnh không có lớp nào được giữ làm nền")
    ap.add_argument("--prefix", default="taco_")
    args = ap.parse_args()

    cmap = load_class_map()["taco"]
    rng = random.Random(0)
    stats, unknown = Counter(), Counter()
    n_img = n_skip = 0

    for ann_name in args.ann:
        coco = json.loads((args.taco / ann_name).read_text(encoding="utf-8"))
        cat2cls = {}
        for c in coco["categories"]:
            if c["name"] not in cmap:
                unknown[c["name"]] += 1
            cat2cls[c["id"]] = cmap.get(c["name"])
        by_img = defaultdict(list)
        for a in coco["annotations"]:
            by_img[a["image_id"]].append(a)

        for im in coco["images"]:
            src = args.taco / im["file_name"]
            if not src.exists():
                n_skip += 1
                continue
            W, H = im["width"], im["height"]
            lines = []
            for a in by_img.get(im["id"], []):
                cls = cat2cls.get(a["category_id"])
                if cls is None:
                    continue
                x, y, w, h = a["bbox"]  # COCO: pixel x_min, y_min, w, h
                if w <= 1 or h <= 1:
                    continue
                cx, cy = (x + w / 2) / W, (y + h / 2) / H
                lines.append(f"{cls} {min(max(cx, 0), 1):.6f} {min(max(cy, 0), 1):.6f} {min(w / W, 1):.6f} {min(h / H, 1):.6f}")
                stats[CLASSES[cls]] += 1
            if not lines and rng.random() > args.keep_empty:
                continue

            stem = args.prefix + im["file_name"].replace("/", "_").rsplit(".", 1)[0]
            split = split_of(stem, args.val_frac)
            dst_img = args.out / "images" / split / f"{stem}.jpg"
            dst_lbl = args.out / "labels" / split / f"{stem}.txt"
            dst_img.parent.mkdir(parents=True, exist_ok=True)
            dst_lbl.parent.mkdir(parents=True, exist_ok=True)

            with Image.open(src) as pil:
                # Toạ độ TACO theo ảnh đã xoay EXIF; nếu tỉ lệ không khớp thì giữ ảnh gốc.
                rot = ImageOps.exif_transpose(pil)
                same = lambda a, b: abs(a[0] / a[1] - b[0] / b[1]) < 0.02  # noqa: E731
                out = rot if same(rot.size, (W, H)) else pil
                if not same(out.size, (W, H)):
                    print(f"[cảnh báo] kích thước lệch {im['file_name']}: {out.size} vs {(W, H)}")
                out = out.convert("RGB")
                if args.max_side and max(out.size) > args.max_side:
                    out.thumbnail((args.max_side, args.max_side))
                out.save(dst_img, "JPEG", quality=92)
            dst_lbl.write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
            n_img += 1

    print(f"Đã ghi {n_img} ảnh vào {args.out} (bỏ qua {n_skip} ảnh chưa tải).")
    print("Số box theo lớp:", dict(stats))
    if unknown:
        print("[cảnh báo] category không có trong class_map.yaml (đã bỏ qua):", list(unknown))


if __name__ == "__main__":
    main()
