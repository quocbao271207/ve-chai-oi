"""Lấy tập con Open Images V7 (box CC BY 4.0, ảnh CC BY 2.0) cho các lớp còn thiếu dữ liệu, ghi thẳng ra YOLO.

Dùng bộ validation + test (nhãn box nhỏ gọn, không cần tải CSV 2 GB của train). Ảnh tải từ bucket S3 công khai.

    python ml/scripts/openimages_subset.py \
        --classes "Mobile phone=ewaste,Computer keyboard=ewaste,Computer mouse=ewaste,Remote control=ewaste,Frying pan=metal,Tin can=metal" \
        --per-class 400

- Bỏ box IsGroupOf (một box bao cả nhóm -> sai khi đếm) và IsDepiction (tranh vẽ, ảnh in).
- Mọi box thuộc các lớp đã ánh xạ trong cùng ảnh đều được ghi nhãn.
"""
from __future__ import annotations

import argparse
import csv
import io
import random
import sys
import urllib.request
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from common import CLASSES, ML_DIR, save_image, split_of

CSV = {
    "classes": "https://storage.googleapis.com/openimages/v7/oidv7-class-descriptions-boxable.csv",
    "validation": "https://storage.googleapis.com/openimages/v5/validation-annotations-bbox.csv",
    "test": "https://storage.googleapis.com/openimages/v5/test-annotations-bbox.csv",
}
IMG = "https://open-images-dataset.s3.amazonaws.com/{split}/{id}.jpg"


def cached(url: str, cache: Path) -> Path:
    dst = cache / url.rsplit("/", 1)[1]
    if not dst.exists():
        print(f"Tải {dst.name} ...", flush=True)
        cache.mkdir(parents=True, exist_ok=True)
        urllib.request.urlretrieve(url, dst)
    return dst


def fetch(url: str) -> bytes | None:
    for _ in range(3):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "vechaioi-ml/0.1"}), timeout=60) as r:
                return r.read()
        except Exception:  # noqa: BLE001
            continue
    return None


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--classes", required=True, help='"Tên lớp Open Images=lớp của mình,..."')
    ap.add_argument("--per-class", type=int, default=400)
    ap.add_argument("--raw", type=Path, default=ML_DIR / "datasets" / "raw" / "openimages")
    ap.add_argument("--out", type=Path, default=ML_DIR / "datasets" / "yolo")
    ap.add_argument("--val-frac", type=float, default=0.15)
    ap.add_argument("--max-side", type=int, default=640)
    ap.add_argument("--prefix", default="oi_")
    ap.add_argument("--workers", type=int, default=16)
    args = ap.parse_args()

    wanted = {}
    for pair in args.classes.split(","):
        name, ours = (x.strip() for x in pair.split("="))
        wanted[name] = CLASSES.index(ours)
    names = {}
    with open(cached(CSV["classes"], args.raw), encoding="utf-8") as f:
        for mid, name in csv.reader(f):
            if name in wanted:
                names[mid] = name
    missing = set(wanted) - set(names.values())
    if missing:
        sys.exit(f"Không thấy lớp trong Open Images: {missing}")

    # image -> list of (cls, xmin, xmax, ymin, ymax); image bị loại nếu có box group/depiction của lớp cần
    boxes: dict[tuple[str, str], list] = defaultdict(list)
    bad: set[tuple[str, str]] = set()
    by_name: dict[str, set] = defaultdict(set)
    for split in ("validation", "test"):
        with open(cached(CSV[split], args.raw), encoding="utf-8") as f:
            for row in csv.DictReader(f):
                name = names.get(row["LabelName"])
                if not name:
                    continue
                key = (split, row["ImageID"])
                if row["IsGroupOf"] == "1" or row["IsDepiction"] == "1":
                    bad.add(key)
                    continue
                boxes[key].append((wanted[name], float(row["XMin"]), float(row["XMax"]), float(row["YMin"]), float(row["YMax"])))
                by_name[name].add(key)

    rng = random.Random(0)
    chosen: set = set()
    for name, keys in by_name.items():
        pool = sorted(k for k in keys if k not in bad)
        rng.shuffle(pool)
        chosen.update(pool[: args.per_class])
        print(f"{name:20s} có {len(pool):5d} ảnh hợp lệ -> lấy {min(len(pool), args.per_class)}")

    img_dir = args.raw / "images"
    img_dir.mkdir(parents=True, exist_ok=True)

    def work(key):
        split, iid = key
        src = img_dir / f"{iid}.jpg"
        if not src.exists():
            data = fetch(IMG.format(split=split, id=iid))
            if not data:
                return None
            src.write_bytes(data)
        stem = f"{args.prefix}{iid}"
        sp = split_of(stem, args.val_frac)
        try:
            save_image(src, args.out / "images" / sp / f"{stem}.jpg", args.max_side, transpose=False)
        except Exception:  # noqa: BLE001 – ảnh hỏng
            return None
        lines = [f"{c} {(x1 + x2) / 2:.6f} {(y1 + y2) / 2:.6f} {x2 - x1:.6f} {y2 - y1:.6f}" for c, x1, x2, y1, y2 in boxes[key]]
        lbl = args.out / "labels" / sp / f"{stem}.txt"
        lbl.parent.mkdir(parents=True, exist_ok=True)
        lbl.write_text("\n".join(lines) + "\n", encoding="utf-8")
        return [c for c, *_ in boxes[key]]

    stats, n = Counter(), 0
    with ThreadPoolExecutor(args.workers) as ex:
        for i, res in enumerate(ex.map(work, sorted(chosen)), 1):
            if res:
                n += 1
                stats.update(CLASSES[c] for c in res)
            if i % 100 == 0:
                print(f"{i}/{len(chosen)}", flush=True)
    print(f"Đã ghi {n} ảnh. Box theo lớp: {dict(stats)}")


if __name__ == "__main__":
    main()
