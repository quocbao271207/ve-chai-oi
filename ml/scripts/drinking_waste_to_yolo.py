"""Remap nhãn YOLO của Kaggle "Drinking Waste Classification" sang id lớp của mình.

Kaggle: kaggle.com/datasets/arkadiyhacks/drinking-waste-classification (giải nén, dùng thư mục YOLO_imgs
chứa cặp .jpg/.txt). Mỗi ảnh chỉ chứa một loại vật và tên file có tiền tố AluCan/Glass/HDPEM/PET.

Hai chế độ / two modes:
  --mode filename (mặc định): lớp lấy theo tiền tố tên file -> an toàn vì thứ tự id gốc chưa được xác minh.
  --mode ids --src-names AluCan,Glass,HDPEM,PET : remap theo id gốc (thứ tự tên = id 0,1,2,...).
Script luôn in bảng (id gốc -> tiền tố file) để bạn kiểm tra thứ tự id gốc.

Cũng dùng được cho export YOLO từ Roboflow: --mode ids --src-names "Aluminum Can,HDPE Plastic,PET Bottle,UHT-Box"
--map-key roboflow_plastic_recyclable  (thứ tự lấy từ data.yaml của export).

    python ml/scripts/drinking_waste_to_yolo.py --src path/to/YOLO_imgs --out ml/datasets/yolo
"""
from __future__ import annotations

import argparse
import random
import re
from collections import Counter
from pathlib import Path

from common import CLASSES, IMG_EXTS, ML_DIR, load_class_map, save_image, split_of


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", type=Path, required=True, help="thư mục chứa ảnh + .txt (tìm đệ quy)")
    ap.add_argument("--out", type=Path, default=ML_DIR / "datasets" / "yolo")
    ap.add_argument("--mode", choices=["filename", "ids"], default="filename")
    ap.add_argument("--src-names", default="", help="tên lớp gốc theo thứ tự id, phân tách bằng dấu phẩy")
    ap.add_argument("--map-key", default="drinking_waste", help="mục trong class_map.yaml")
    ap.add_argument("--val-frac", type=float, default=0.15)
    ap.add_argument("--max-side", type=int, default=1280)
    ap.add_argument("--prefix", default="dw_")
    ap.add_argument("--per-class", type=int, default=0, help="giới hạn số ảnh mỗi lớp (0 = tất cả) — bộ này 1 vật/ảnh, dễ lấn át dữ liệu khác")
    args = ap.parse_args()

    name2cls: dict = load_class_map()[args.map_key]
    prefixes = sorted(name2cls, key=len, reverse=True)
    src_names = [s.strip() for s in args.src_names.split(",") if s.strip()]
    if args.mode == "ids" and not src_names:
        ap.error("--mode ids cần --src-names")

    check, stats, taken = Counter(), Counter(), Counter()
    n = 0
    imgs = sorted(p for p in args.src.rglob("*") if p.suffix.lower() in IMG_EXTS)
    random.Random(0).shuffle(imgs)
    for img in imgs:
        txt = img.with_suffix(".txt")
        if not txt.exists():
            continue
        m = re.match("|".join(map(re.escape, prefixes)), img.name)
        file_cls = name2cls[m.group(0)] if m else None
        lines = []
        for row in txt.read_text(encoding="utf-8").split("\n"):
            p = row.split()
            if len(p) != 5:
                continue
            src_id = int(float(p[0]))
            check[(src_id, m.group(0) if m else "?")] += 1
            if args.mode == "filename":
                cls = file_cls
            else:
                cls = name2cls.get(src_names[src_id]) if src_id < len(src_names) else None
            if cls is None:
                continue
            lines.append(" ".join([str(cls)] + p[1:]))
            stats[CLASSES[cls]] += 1
        if not lines:
            continue
        key = lines[0].split()[0]
        if args.per_class and taken[key] >= args.per_class:
            continue
        taken[key] += 1
        stem = args.prefix + re.sub(r"[^\w\-]", "_", img.stem)
        split = split_of(stem, args.val_frac)
        # Giữ hướng pixel gốc (không xoay EXIF) vì nhãn YOLO gốc tính theo pixel lưu trong file.
        save_image(img, args.out / "images" / split / f"{stem}.jpg", args.max_side, transpose=False)
        lbl = args.out / "labels" / split / f"{stem}.txt"
        lbl.parent.mkdir(parents=True, exist_ok=True)
        lbl.write_text("\n".join(lines) + "\n", encoding="utf-8")
        n += 1

    print("Kiểm tra thứ tự id gốc (id gốc, tiền tố file) -> số box:")
    for (sid, pre), c in sorted(check.items()):
        print(f"  id {sid} | {pre:6s} | {c}")
    print(f"Đã ghi {n} ảnh. Box theo lớp: {dict(stats)}")
    print("Lưu ý: hãy mở vài ảnh kèm box để chắc box không bị lệch/xoay.")


if __name__ == "__main__":
    main()
