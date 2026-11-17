"""Ghép ảnh "ĐỐNG VE CHAI" nhiều vật (5–25 vật chồng lên nhau) để model học đếm cả đống.

    python ml/scripts/make_piles.py --train 3000 --val 300

Không bộ dữ liệu công khai nào có ảnh đống phế liệu trong nhà, nên tự ghép:
  nền thật (sàn nhà Drinking Waste, mặt đất TACO/GIZ, giữ nguyên vật sẵn có + nhãn của nó)
  + 5–25 vật đã tách nền (make_cutouts.py), dồn quanh một tâm như một đống,
  xoay/lật/đổi sáng, có bóng đổ, che khuất lẫn nhau.
Nhãn = khung của PHẦN CÒN THẤY; vật bị che quá nhiều (thấy < 35%) thì không gán nhãn.
Ghi thẳng vào ml/datasets/yolo6 với tiền tố pile_.
"""
from __future__ import annotations

import argparse
import random
from pathlib import Path

import cv2
import numpy as np

from common import ML_DIR
from make_groups import GROUPS

YOLO = ML_DIR / "datasets" / "yolo6"
CUT = ML_DIR / "datasets" / "cutouts"
WEIGHT = {"plastic": 1.3, "can": 1.3, "metal": 1.6, "paper": 1.0, "glass": 0.9, "ewaste": 0.8}
# Kích thước tương đối (cạnh dài / cạnh ngắn ảnh) theo nhóm: lon nhỏ, thùng giấy to.
SIZE = {"plastic": (0.14, 0.32), "can": (0.09, 0.2), "metal": (0.12, 0.32), "paper": (0.16, 0.42), "glass": (0.12, 0.3), "ewaste": (0.1, 0.3)}


def read_labels(p: Path):
    if not p.exists():
        return []
    return [(int(r[0]), *map(float, r[1:5])) for r in (ln.split() for ln in p.read_text(encoding="utf-8").splitlines()) if len(r) == 5]


def augment(rgba, rng: random.Random, target: int):
    h, w = rgba.shape[:2]
    s = target / max(h, w)
    rgba = cv2.resize(rgba, (max(4, int(w * s)), max(4, int(h * s))), interpolation=cv2.INTER_AREA if s < 1 else cv2.INTER_LINEAR)
    if rng.random() < 0.5:
        rgba = rgba[:, ::-1]
    ang = rng.uniform(-180, 180) if rng.random() < 0.7 else rng.uniform(-20, 20)
    h, w = rgba.shape[:2]
    M = cv2.getRotationMatrix2D((w / 2, h / 2), ang, 1.0)
    c, s_ = abs(M[0, 0]), abs(M[0, 1])
    nw, nh = int(h * s_ + w * c), int(h * c + w * s_)
    M[0, 2] += nw / 2 - w / 2
    M[1, 2] += nh / 2 - h / 2
    rgba = cv2.warpAffine(np.ascontiguousarray(rgba), M, (nw, nh), flags=cv2.INTER_LINEAR, borderValue=(0, 0, 0, 0))
    rgb = rgba[..., :3].astype(np.float32)
    rgb = rgb * rng.uniform(0.75, 1.2) + rng.uniform(-18, 18)
    if rng.random() < 0.3:  # ám màu nhẹ theo ánh đèn
        rgb *= np.array([rng.uniform(0.9, 1.1) for _ in range(3)], np.float32)
    a = rgba[..., 3]
    a = cv2.erode(a, np.ones((3, 3), np.uint8))
    a = cv2.GaussianBlur(a, (3, 3), 0)
    return np.clip(rgb, 0, 255).astype(np.uint8), a


def make_one(bases, cutouts, rng: random.Random, max_side=640):
    base_img, base_lbl = rng.choice(bases)
    img = cv2.imread(str(base_img))
    H, W = img.shape[:2]
    s = max_side / max(H, W)
    if s < 1:
        img = cv2.resize(img, (int(W * s), int(H * s)), interpolation=cv2.INTER_AREA)
    H, W = img.shape[:2]
    img = img.astype(np.float32)
    owner = np.full((H, W), -1, np.int32)
    objs = []  # (group, total_px)
    for c, cx, cy, w, h in read_labels(base_lbl):
        x1, y1, x2, y2 = int((cx - w / 2) * W), int((cy - h / 2) * H), int((cx + w / 2) * W), int((cy + h / 2) * H)
        owner[max(0, y1):y2, max(0, x1):x2] = len(objs)
        objs.append((c, max(1, (y2 - y1) * (x2 - x1)), True))

    groups = rng.sample(GROUPS, k=rng.choice([1, 2, 2, 3, 3, 4]))
    gw = [WEIGHT[g] for g in groups]
    n = rng.randint(5, 25)
    m = min(H, W)
    px, py = rng.uniform(0.3, 0.7) * W, rng.uniform(0.4, 0.7) * H
    spread = rng.uniform(0.12, 0.25) * m
    shrink = 1.0 if n < 12 else rng.uniform(0.65, 0.9)  # đống càng nhiều vật -> vật càng nhỏ
    for _ in range(n):
        g = rng.choices(groups, gw)[0]
        pool = cutouts[g]
        if not pool:
            continue
        rgba = cv2.imread(str(rng.choice(pool)), cv2.IMREAD_UNCHANGED)
        if rgba is None or rgba.ndim != 3 or rgba.shape[2] != 4:
            continue
        lo, hi = SIZE[g]
        rgb, a = augment(rgba, rng, int(rng.uniform(lo, hi) * m * shrink))
        h, w = a.shape
        cx, cy = int(rng.gauss(px, spread)), int(rng.gauss(py, spread * 0.7))
        x1, y1 = cx - w // 2, cy - h // 2
        X1, Y1, X2, Y2 = max(0, x1), max(0, y1), min(W, x1 + w), min(H, y1 + h)
        if X2 - X1 < 8 or Y2 - Y1 < 8:
            continue
        ca = a[Y1 - y1:Y2 - y1, X1 - x1:X2 - x1].astype(np.float32) / 255
        crgb = rgb[Y1 - y1:Y2 - y1, X1 - x1:X2 - x1].astype(np.float32)
        # bóng đổ mềm lệch xuống dưới-phải
        off = max(2, int(0.04 * max(w, h)))
        sh = cv2.GaussianBlur(ca, (0, 0), max(1.0, off * 0.8)) * rng.uniform(0.25, 0.45)
        sy1, sx1 = min(H, Y1 + off), min(W, X1 + off)
        sy2, sx2 = min(H, Y2 + off), min(W, X2 + off)
        if sy2 > sy1 and sx2 > sx1:
            img[sy1:sy2, sx1:sx2] *= (1 - sh[: sy2 - sy1, : sx2 - sx1])[..., None]
        img[Y1:Y2, X1:X2] = img[Y1:Y2, X1:X2] * (1 - ca[..., None]) + crgb * ca[..., None]
        vis = ca > 0.5
        region = owner[Y1:Y2, X1:X2]
        region[vis] = len(objs)
        objs.append((GROUPS.index(g), int(vis.sum()), False))

    lines = []
    for i, (c, total, is_base) in enumerate(objs):
        ys, xs = np.where(owner == i)
        if len(xs) == 0 or len(xs) / total < (0.5 if is_base else 0.35):
            continue
        x1, x2, y1, y2 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
        if min(x2 - x1, y2 - y1) < 6:
            continue
        lines.append(f"{c} {(x1 + x2) / 2 / W:.6f} {(y1 + y2) / 2 / H:.6f} {(x2 - x1) / W:.6f} {(y2 - y1) / H:.6f}")
    out = np.clip(img, 0, 255).astype(np.uint8)
    if rng.random() < 0.3:
        out = cv2.GaussianBlur(out, (3, 3), 0)
    return out, lines


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--train", type=int, default=3000)
    ap.add_argument("--val", type=int, default=300)
    ap.add_argument("--seed", type=int, default=0)
    args = ap.parse_args()
    for sp, n in (("train", args.train), ("val", args.val)):
        rng = random.Random(args.seed + (0 if sp == "train" else 1))
        bases = []
        for pre, k in (("dw_", 3), ("taco_", 2), ("giz_", 1)):  # trọng số: sàn nhà nhiều hơn
            for p in sorted((YOLO / "images" / sp).glob(f"{pre}*.jpg")):
                lp = YOLO / "labels" / sp / f"{p.stem}.txt"
                # bỏ nền có sẵn vật quá to (ảnh cận cảnh 1 chai) -> đống bị đè lên một vật khổng lồ
                if all(w * h < 0.06 for _, _, _, w, h in read_labels(lp)):
                    bases += [(p, lp)] * k
        cutouts = {g: sorted((CUT / sp / g).glob("*.png")) for g in GROUPS}
        for old in (YOLO / "images" / sp).glob("pile_*"):
            old.unlink()
        for old in (YOLO / "labels" / sp).glob("pile_*"):
            old.unlink()
        total = 0
        for i in range(n):
            img, lines = make_one(bases, cutouts, rng)
            stem = f"pile_{sp}_{i:05d}"
            cv2.imwrite(str(YOLO / "images" / sp / f"{stem}.jpg"), img, [cv2.IMWRITE_JPEG_QUALITY, rng.randint(72, 94)])
            (YOLO / "labels" / sp / f"{stem}.txt").write_text("\n".join(lines) + ("\n" if lines else ""), encoding="utf-8")
            total += len(lines)
            if (i + 1) % 500 == 0:
                print(f"{sp} {i + 1}/{n}", flush=True)
        print(f"{sp}: {n} ảnh, trung bình {total / max(1, n):.1f} vật/ảnh")


if __name__ == "__main__":
    main()
