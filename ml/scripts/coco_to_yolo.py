"""Chuyển một bộ COCO bất kỳ (vd. export Roboflow `_annotations.coco.json`) sang YOLO với lớp của mình.

    python ml/scripts/coco_to_yolo.py --src ml/datasets/raw/garbage_hf/ex \
        --map "cardboard=carton,glass=glass,paper=paper" --drop "metal,plastic" --prefix gb_ --limit 3000

- Tìm đệ quy mọi file *.json dạng COCO trong --src (ảnh nằm cùng thư mục với file json).
- --map: tên lớp gốc = tên lớp của mình. Lớp gốc không có trong --map và không có trong --drop bị bỏ qua
  (coi như nền, vd. "biodegradable").
- --drop: ảnh chứa BẤT KỲ box nào thuộc các lớp này sẽ bị loại hẳn (lớp gộp nhiều loại của mình, vd.
  "plastic" vừa là PET vừa là HDPE — giữ ảnh mà không gán nhãn sẽ dạy model rằng đó là nền).
"""
from __future__ import annotations

import argparse
import hashlib
import json
import random
from collections import Counter
from pathlib import Path

from common import CLASSES, ML_DIR, save_image, split_of


def parse_map(s: str) -> dict[str, int]:
    out = {}
    for pair in filter(None, (p.strip() for p in s.split(","))):
        src, dst = (x.strip() for x in pair.split("="))
        out[src] = CLASSES.index(dst)
    return out


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--src", type=Path, required=True)
    ap.add_argument("--out", type=Path, default=ML_DIR / "datasets" / "yolo")
    ap.add_argument("--map", required=True)
    ap.add_argument("--drop", default="")
    ap.add_argument("--prefix", required=True)
    ap.add_argument("--limit", type=int, default=0, help="số ảnh tối đa (0 = tất cả)")
    ap.add_argument("--val-frac", type=float, default=0.15)
    ap.add_argument("--max-side", type=int, default=640)
    ap.add_argument("--min-area", type=float, default=0.0004, help="bỏ box nhỏ hơn tỉ lệ diện tích này")
    args = ap.parse_args()

    name2cls = parse_map(args.map)
    drop = {d.strip() for d in args.drop.split(",") if d.strip()}
    items = []  # (img_path, W, H, lines)
    stats, skipped = Counter(), Counter()
    for js in sorted(args.src.rglob("*.json")):
        coco = json.loads(js.read_text(encoding="utf-8"))
        cats = {c["id"]: c["name"] for c in coco["categories"]}
        anns: dict[int, list] = {}
        for a in coco["annotations"]:
            anns.setdefault(a["image_id"], []).append(a)
        for im in coco["images"]:
            names = [cats[a["category_id"]] for a in anns.get(im["id"], [])]
            if any(n in drop for n in names):
                skipped["drop"] += 1
                continue
            W, H = im["width"], im["height"]
            lines = []
            for a in anns.get(im["id"], []):
                cls = name2cls.get(cats[a["category_id"]])
                x, y, w, h = a["bbox"]
                if cls is None or w * h < args.min_area * W * H:
                    continue
                lines.append(f"{cls} {(x + w / 2) / W:.6f} {(y + h / 2) / H:.6f} {min(w / W, 1):.6f} {min(h / H, 1):.6f}")
            if not lines:
                skipped["no_label"] += 1
                continue
            items.append((js.parent / im["file_name"], lines))

    random.Random(0).shuffle(items)
    if args.limit:
        items = items[: args.limit]
    n = 0
    for img, lines in items:
        if not img.exists():
            skipped["missing"] += 1
            continue
        stem = args.prefix + img.stem.split(".rf.")[0][:60] + "_" + hashlib.md5(img.name.encode()).hexdigest()[:6]
        split = split_of(stem, args.val_frac)
        save_image(img, args.out / "images" / split / f"{stem}.jpg", args.max_side, transpose=False)
        lbl = args.out / "labels" / split / f"{stem}.txt"
        lbl.parent.mkdir(parents=True, exist_ok=True)
        lbl.write_text("\n".join(lines) + "\n", encoding="utf-8")
        for ln in lines:
            stats[CLASSES[int(ln.split()[0])]] += 1
        n += 1
    print(f"Đã ghi {n} ảnh. Box theo lớp: {dict(stats)}. Bỏ qua: {dict(skipped)}")


if __name__ == "__main__":
    main()
