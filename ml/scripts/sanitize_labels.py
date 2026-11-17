"""Làm sạch nhãn YOLO: kẹp box vào khung ảnh [0,1], bỏ box quá nhỏ/hỏng và dòng sai định dạng.

    python ml/scripts/sanitize_labels.py [--labels ml/datasets/yolo/labels] [--min-side 0.004]
"""
from __future__ import annotations

import argparse
from pathlib import Path

from common import CLASSES, ML_DIR


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--labels", type=Path, default=ML_DIR / "datasets" / "yolo" / "labels")
    ap.add_argument("--min-side", type=float, default=0.004)
    args = ap.parse_args()
    fixed = dropped = files = 0
    for f in args.labels.rglob("*.txt"):
        out, changed = [], False
        for r in f.read_text(encoding="utf-8").splitlines():
            p = r.split()
            if not p:
                continue
            try:
                c = int(float(p[0]))
                cx, cy, w, h = map(float, p[1:5])
                assert 0 <= c < len(CLASSES) and len(p) == 5
            except (ValueError, AssertionError):
                dropped += 1
                changed = True
                continue
            x1, y1 = max(0.0, cx - w / 2), max(0.0, cy - h / 2)
            x2, y2 = min(1.0, cx + w / 2), min(1.0, cy + h / 2)
            if x2 - x1 < args.min_side or y2 - y1 < args.min_side:
                dropped += 1
                changed = True
                continue
            line = f"{c} {(x1 + x2) / 2:.6f} {(y1 + y2) / 2:.6f} {x2 - x1:.6f} {y2 - y1:.6f}"
            if (x1, y1, x2, y2) != (cx - w / 2, cy - h / 2, cx + w / 2, cy + h / 2):
                fixed += 1
                changed = True
            out.append(line)
        if changed:
            files += 1
            f.write_text("\n".join(out) + ("\n" if out else ""), encoding="utf-8")
    print(f"Sửa {fixed} box, bỏ {dropped} box/dòng hỏng trong {files} file.")


if __name__ == "__main__":
    main()
