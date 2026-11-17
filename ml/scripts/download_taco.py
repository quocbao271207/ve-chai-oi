"""Tải TACO (annotations + ảnh) về ml/datasets/taco.  Download TACO annotations + images.

Nguồn: github.com/pedropro/TACO (data/annotations.json; ảnh lấy từ trường flickr_url,
dự phòng flickr_640_url). Chạy lại sẽ bỏ qua file đã có (resume được).

    python ml/scripts/download_taco.py                  # bản chính thức (~1500 ảnh, ~2.7 GB)
    python ml/scripts/download_taco.py --unofficial     # thêm annotations_unofficial.json
    python ml/scripts/download_taco.py --small          # dùng ảnh 640px (flickr_640_url), nhẹ hơn nhiều
"""
from __future__ import annotations

import argparse
import json
import sys
import time
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path

from common import ML_DIR

RAW = "https://raw.githubusercontent.com/pedropro/TACO/master/data/"
ANN_FILES = {"official": "annotations.json", "unofficial": "annotations_unofficial.json"}


def fetch(url: str, dst: Path, retries: int = 3, timeout: int = 60) -> bool:
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "vechaioi-ml/0.1"})
            with urllib.request.urlopen(req, timeout=timeout) as r:
                data = r.read()
            tmp = dst.with_suffix(dst.suffix + ".part")
            tmp.write_bytes(data)
            tmp.replace(dst)  # ghi file tạm rồi đổi tên -> không bị file dở dang
            return True
        except Exception as e:  # noqa: BLE001
            if attempt == retries - 1:
                print(f"\n[lỗi] {url}: {e}", file=sys.stderr)
            time.sleep(2 * (attempt + 1))
    return False


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--out", type=Path, default=ML_DIR / "datasets" / "taco")
    ap.add_argument("--unofficial", action="store_true", help="tải thêm bộ nhãn chưa kiểm duyệt")
    ap.add_argument("--small", action="store_true", help="tải ảnh 640px thay vì ảnh gốc")
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--limit", type=int, default=0, help="chỉ tải N ảnh đầu (để thử)")
    args = ap.parse_args()

    args.out.mkdir(parents=True, exist_ok=True)
    keys = ["official"] + (["unofficial"] if args.unofficial else [])
    jobs: list[tuple[str, Path]] = []
    for k in keys:
        ann_path = args.out / ANN_FILES[k]
        if not ann_path.exists():
            print(f"Tải {ANN_FILES[k]} ...")
            if not fetch(RAW + ANN_FILES[k], ann_path):
                sys.exit(f"Không tải được {ANN_FILES[k]}")
        ann = json.loads(ann_path.read_text(encoding="utf-8"))
        print(f"{k}: {len(ann['images'])} ảnh, {len(ann['annotations'])} nhãn, {len(ann['categories'])} category")
        for im in ann["images"]:
            url = (im.get("flickr_640_url") if args.small else None) or im.get("flickr_url") or im.get("flickr_640_url")
            dst = args.out / im["file_name"]          # vd: batch_1/000006.jpg
            if url and not dst.exists():
                jobs.append((url, dst))

    if args.limit:
        jobs = jobs[: args.limit]
    print(f"Cần tải {len(jobs)} ảnh vào {args.out}")
    ok = 0
    with ThreadPoolExecutor(args.workers) as ex:
        futs = []
        for url, dst in jobs:
            dst.parent.mkdir(parents=True, exist_ok=True)
            futs.append(ex.submit(fetch, url, dst))
        for i, f in enumerate(as_completed(futs), 1):
            ok += f.result()
            print(f"\r{i}/{len(jobs)} (ok {ok})", end="", flush=True)
    print(f"\nXong. Lỗi: {len(jobs) - ok} ảnh (chạy lại để thử tiếp).")
    if args.small:
        print("Lưu ý: ảnh 640px nhỏ hơn kích thước trong annotations -> taco_to_yolo.py dùng toạ độ chuẩn hoá nên vẫn đúng.")


if __name__ == "__main__":
    main()
