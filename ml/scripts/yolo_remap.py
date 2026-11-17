"""Đổi id lớp của một bộ YOLO có sẵn (thư mục images/ + labels/) sang lớp của mình.

    python ml/scripts/yolo_remap.py --src "ml/datasets/raw/giz_ewaste/YOLO with Pictures" \
        --map "0=ewaste,1=metal,2=ewaste,3=ewaste,4=ewaste,5=ewaste,6=ewaste" --drop-ids 7 --prefix giz_ --transpose

--transpose: ảnh chụp điện thoại có cờ xoay EXIF và công cụ gán nhãn (Label Studio) hiển thị ảnh ĐÃ xoay,
nên phải xoay ảnh theo EXIF khi lưu để khớp nhãn. Kiểm tra bằng mắt vài ảnh sau khi chuyển.
"""
from __future__ import annotations

import argparse
import hashlib
from collections import Counter
from pathlib import Path

from common import CLASSES, IMG_EXTS, ML_DIR, save_image, split_of


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", type=Path, required=True, help="thư mục có images/ và labels/")
    ap.add_argument("--map", required=True, help='"id gốc=lớp của mình,..."; id không có trong map bị bỏ qua')
    ap.add_argument("--drop-ids", default="", help="ảnh chứa các id này bị loại hẳn")
    ap.add_argument("--prefix", required=True)
    ap.add_argument("--out", type=Path, default=ML_DIR / "datasets" / "yolo")
    ap.add_argument("--transpose", action="store_true")
    ap.add_argument("--max-side", type=int, default=640)
    ap.add_argument("--val-frac", type=float, default=0.15)
    args = ap.parse_args()

    remap = {int(a): CLASSES.index(b) for a, b in (p.split("=") for p in args.map.split(","))}
    drop = {int(x) for x in args.drop_ids.split(",") if x.strip()}
    stats, skipped, n = Counter(), Counter(), 0
    for img in sorted(p for p in (args.src / "images").iterdir() if p.suffix.lower() in IMG_EXTS):
        lbl = args.src / "labels" / f"{img.stem}.txt"
        if not lbl.exists():
            skipped["no_label"] += 1
            continue
        rows = [r.split() for r in lbl.read_text(encoding="utf-8").splitlines() if r.strip()]
        if any(int(r[0]) in drop for r in rows):
            skipped["drop"] += 1
            continue
        lines = [" ".join([str(remap[int(r[0])])] + r[1:5]) for r in rows if int(r[0]) in remap]
        if not lines:
            skipped["empty"] += 1
            continue
        stem = args.prefix + hashlib.md5(img.name.encode()).hexdigest()[:10]
        sp = split_of(stem, args.val_frac)
        save_image(img, args.out / "images" / sp / f"{stem}.jpg", args.max_side, transpose=args.transpose)
        out = args.out / "labels" / sp / f"{stem}.txt"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text("\n".join(lines) + "\n", encoding="utf-8")
        stats.update(CLASSES[int(ln.split()[0])] for ln in lines)
        n += 1
    print(f"Đã ghi {n} ảnh. Box theo lớp: {dict(stats)}. Bỏ qua: {dict(skipped)}")


if __name__ == "__main__":
    main()
