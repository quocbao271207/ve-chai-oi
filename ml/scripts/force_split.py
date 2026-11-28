"""Ép split của yolo6 khớp tập val CỐ ĐỊNH (ml/val_manifest.tsv) — dùng khi dựng lại dữ liệu ở máy khác.

    python ml/scripts/force_split.py            # chạy SAU make_groups.py, TRƯỚC make_cutouts.py / make_piles.py
    python ml/scripts/force_split.py --check    # chỉ đối chiếu nhãn val với manifest (sau make_piles)

Mọi ảnh có tên trong manifest → val; ảnh val khác → train. Nhờ vậy model huấn luyện ở máy khác
KHÔNG bao giờ thấy ảnh val (và vật cắt từ ảnh val) mà ta dùng để chấm điểm.
"""
from __future__ import annotations

import argparse
import hashlib
import shutil
from pathlib import Path

from common import ML_DIR

Y = ML_DIR / "datasets" / "yolo6"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--check", action="store_true")
    args = ap.parse_args()
    man = dict(ln.split("\t") for ln in (ML_DIR / "val_manifest.tsv").read_text(encoding="utf-8").splitlines() if ln.strip())
    if args.check:
        same = diff = missing = 0
        for stem, h in man.items():
            lp = Y / "labels" / "val" / f"{stem}.txt"
            ip = Y / "images" / "val" / f"{stem}.jpg"
            if not ip.exists():
                missing += 1
                continue
            hh = hashlib.md5(lp.read_text(encoding="utf-8").replace("\r", "").strip().encode()).hexdigest()[:12] if lp.exists() else "-"
            same += hh == h
            diff += hh != h
        extra = sum(1 for p in (Y / "images" / "val").glob("*.jpg") if p.stem not in man)
        print(f"val khớp nhãn: {same}  lệch nhãn: {diff}  thiếu: {missing}  thừa: {extra}  (manifest {len(man)})")
        return
    moved = {"to_val": 0, "to_train": 0}
    for sp_from, sp_to, cond in (("train", "val", lambda s: s in man), ("val", "train", lambda s: s not in man and not s.startswith("pile_"))):
        for ip in list((Y / "images" / sp_from).glob("*.jpg")):
            if not cond(ip.stem):
                continue
            for kind, ext in (("images", ".jpg"), ("labels", ".txt")):
                src = Y / kind / sp_from / f"{ip.stem}{ext}"
                if src.exists() or src.is_symlink():
                    dst = Y / kind / sp_to / f"{ip.stem}{ext}"
                    dst.parent.mkdir(parents=True, exist_ok=True)
                    shutil.move(str(src), str(dst))
            moved["to_val" if sp_to == "val" else "to_train"] += 1
    print("đã chuyển:", moved)


if __name__ == "__main__":
    main()
