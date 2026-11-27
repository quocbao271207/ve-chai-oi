"""Đóng gói dataset 6 nhóm + script + model khởi đầu thành 1 file zip để train trên GPU Colab.

    python ml/scripts/pack_for_colab.py --kit    # -> ml/colab/vechai_ml_kit.zip (~6 MB, notebook tự dựng dataset)
    python ml/scripts/pack_for_colab.py          # -> ml/colab/vechai6_colab.zip (~1,2 GB, kèm sẵn ảnh)

Trong zip:
  yolo6/images/{train,val}/*.jpg, yolo6/labels/{train,val}/*.txt   (bỏ file cache .npy/.cache)
  data6.yaml                         – trỏ tới /content/data/yolo6
  start.pt                           – model bản 1 (vechai416) để học tiếp, hội tụ nhanh hơn
  scripts/{common,make_groups,eval_count}.py – để đo khả năng đếm ngay trên Colab
Ảnh JPEG đã nén sẵn nên zip dùng chế độ STORED (không nén lại) – đóng gói nhanh.
Tải file zip lên Google Drive: MyDrive/vechai/vechai6_colab.zip rồi mở ml/colab/train_colab.ipynb.
"""
from __future__ import annotations

import argparse
import zipfile
from pathlib import Path

from common import ML_DIR

DATA_YAML = """path: /content/data/yolo6
train: images/train
val: images/val
nc: 6
names:
  0: plastic
  1: can
  2: metal
  3: paper
  4: glass
  5: ewaste
"""


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", type=Path, default=ML_DIR / "datasets" / "yolo6")
    ap.add_argument("--start", type=Path, default=ML_DIR / "runs" / "vechai" / "vechai416" / "weights" / "best.pt")
    ap.add_argument("--out", type=Path, default=None)
    ap.add_argument("--kit", action="store_true", help="chỉ script + model khởi đầu; Colab tự tải & dựng dataset (build_colab.sh)")
    args = ap.parse_args()
    if args.kit:
        out = args.out or ML_DIR / "colab" / "vechai_ml_kit.zip"
        out.parent.mkdir(parents=True, exist_ok=True)
        with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
            z.write(args.start, "start.pt")
            z.write(ML_DIR / "class_map.yaml", "class_map.yaml")
            for f in sorted((ML_DIR / "scripts").iterdir()):
                if f.suffix in (".py", ".sh", ".mjs"):
                    z.write(f, f"scripts/{f.name}")
        print(f"Đã ghi {out} ({out.stat().st_size / 1e6:.1f} MB)")
        return
    args.out = args.out or ML_DIR / "colab" / "vechai6_colab.zip"
    args.out.parent.mkdir(parents=True, exist_ok=True)
    n = 0
    with zipfile.ZipFile(args.out, "w", zipfile.ZIP_STORED) as z:
        z.writestr("data6.yaml", DATA_YAML)
        z.write(args.start, "start.pt")
        for s in ("common.py", "make_groups.py", "eval_count.py", "count_lab.py"):
            z.write(ML_DIR / "scripts" / s, f"scripts/{s}")
        for kind, ext in (("images", ".jpg"), ("labels", ".txt")):
            for split in ("train", "val"):
                for f in sorted((args.data / kind / split).glob(f"*{ext}")):
                    z.write(f, f"yolo6/{kind}/{split}/{f.name}")
                    n += 1
    print(f"Đã ghi {args.out} ({args.out.stat().st_size / 1e9:.2f} GB, {n} file ảnh+nhãn)")


if __name__ == "__main__":
    main()
