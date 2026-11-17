"""Tách từng vật (nền trong suốt) từ dataset nhóm để ghép thành ảnh "đống ve chai" nhiều vật.

    python ml/scripts/make_cutouts.py          # -> ml/datasets/cutouts/{train,val}/{nhóm}/*.png

- TACO: dùng polygon phân đoạn có sẵn (viền chính xác).
- Drinking Waste / Garbage / Open Images / GIZ: chỉ có box -> tách nền bằng GrabCut, loại mặt nạ hỏng.
Chia train/val theo ảnh gốc (giữ nguyên split của yolo6) -> không rò rỉ vật val vào ảnh train.
"""
from __future__ import annotations

import argparse
import json
import random
from collections import Counter, defaultdict
from multiprocessing import Pool
from pathlib import Path

import cv2
import numpy as np

from common import ML_DIR, load_class_map
from make_groups import GROUPS, OLD2NEW

YOLO = ML_DIR / "datasets" / "yolo6"
TACO = ML_DIR / "datasets" / "taco"


def find_split(stem: str):
    for sp in ("train", "val"):
        p = YOLO / "images" / sp / f"{stem}.jpg"
        if p.exists():
            return sp, p
    return None, None


def save_rgba(img, mask, dst: Path):
    ys, xs = np.where(mask > 0)
    if len(xs) == 0:
        return False
    x1, x2, y1, y2 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    rgba = np.dstack([img[y1:y2, x1:x2], mask[y1:y2, x1:x2]])
    dst.parent.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(dst), rgba)
    return True


def taco_jobs():
    cmap = load_class_map()["taco"]
    jobs = []
    for ann_name in ("annotations.json", "annotations_unofficial.json"):
        p = TACO / ann_name
        if not p.exists():
            continue
        coco = json.loads(p.read_text(encoding="utf-8"))
        cat = {c["id"]: cmap.get(c["name"]) for c in coco["categories"]}
        by_img = defaultdict(list)
        for a in coco["annotations"]:
            old = cat.get(a["category_id"])
            if old in OLD2NEW and a.get("segmentation") and isinstance(a["segmentation"], list):
                by_img[a["image_id"]].append((OLD2NEW[old], a["segmentation"], a["bbox"]))
        for im in coco["images"]:
            if im["id"] not in by_img:
                continue
            stem = "taco_" + im["file_name"].replace("/", "_").rsplit(".", 1)[0]
            jobs.append(("taco", stem, im["width"], im["height"], by_img[im["id"]]))
    return jobs


def run_taco(job):
    _, stem, W, H, anns = job
    sp, path = find_split(stem)
    if not sp:
        return []
    img = cv2.imread(str(path))
    if img is None:
        return []
    s = img.shape[1] / W
    out = []
    for i, (g, segs, bbox) in enumerate(anns):
        if min(bbox[2], bbox[3]) * s < 40:
            continue
        mask = np.zeros(img.shape[:2], np.uint8)
        for poly in segs:
            pts = (np.array(poly, np.float32).reshape(-1, 2) * s).astype(np.int32)
            cv2.fillPoly(mask, [pts], 255)
        dst = ML_DIR / "datasets" / "cutouts" / sp / GROUPS[g] / f"{stem}_{i}.png"
        if save_rgba(img, mask, dst):
            out.append((sp, GROUPS[g]))
    return out


def run_grabcut(job):
    _, sp, path, boxes = job
    img = cv2.imread(str(path))
    if img is None:
        return []
    H, W = img.shape[:2]
    out = []
    for i, (g, cx, cy, w, h) in enumerate(boxes):
        bw, bh = w * W, h * H
        if min(bw, bh) < 48 or w * h > 0.55:
            continue
        x1, y1 = int((cx - w / 2) * W), int((cy - h / 2) * H)
        x2, y2 = int((cx + w / 2) * W), int((cy + h / 2) * H)
        m = int(max(bw, bh) * 0.12) + 4
        X1, Y1, X2, Y2 = max(0, x1 - m), max(0, y1 - m), min(W, x2 + m), min(H, y2 + m)
        crop = img[Y1:Y2, X1:X2]
        sc = min(1.0, 220 / max(crop.shape[:2]))
        small = cv2.resize(crop, None, fx=sc, fy=sc, interpolation=cv2.INTER_AREA) if sc < 1 else crop.copy()
        rect = (int((x1 - X1) * sc), int((y1 - Y1) * sc), max(2, int((x2 - x1) * sc)), max(2, int((y2 - y1) * sc)))
        mask = np.zeros(small.shape[:2], np.uint8)
        try:
            cv2.grabCut(small, mask, rect, np.zeros((1, 65)), np.zeros((1, 65)), 4, cv2.GC_INIT_WITH_RECT)
        except cv2.error:
            continue
        fg = np.where((mask == cv2.GC_FGD) | (mask == cv2.GC_PR_FGD), 255, 0).astype(np.uint8)
        fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, np.ones((3, 3), np.uint8))
        n, lab, stats, _ = cv2.connectedComponentsWithStats(fg)
        if n <= 1:
            continue
        k = 1 + int(np.argmax(stats[1:, cv2.CC_STAT_AREA]))  # giữ mảng lớn nhất
        fg = np.where(lab == k, 255, 0).astype(np.uint8)
        fill = fg.sum() / 255 / max(1, rect[2] * rect[3])
        if not 0.3 <= fill <= 0.96:
            continue
        fg = cv2.resize(fg, (crop.shape[1], crop.shape[0]), interpolation=cv2.INTER_LINEAR)
        dst = ML_DIR / "datasets" / "cutouts" / sp / GROUPS[g] / f"{path.stem}_{i}.png"
        if save_rgba(crop, fg, dst):
            out.append((sp, GROUPS[g]))
    return out


def run(job):
    try:
        return run_taco(job) if job[0] == "taco" else run_grabcut(job)
    except Exception as e:  # noqa: BLE001
        print("lỗi", job[1], e)
        return []


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--per-source-group", type=int, default=450, help="số ảnh tối đa mỗi (nguồn, nhóm) cho GrabCut")
    ap.add_argument("--workers", type=int, default=6)
    args = ap.parse_args()
    rng = random.Random(0)

    jobs = taco_jobs()
    per = defaultdict(list)
    for sp in ("train", "val"):
        for lp in (YOLO / "labels" / sp).glob("*.txt"):
            src = lp.stem.split("_", 1)[0]
            if src not in ("dw", "gb", "oi", "giz"):
                continue
            rows = [ln.split() for ln in lp.read_text(encoding="utf-8").splitlines() if ln.strip()]
            boxes = [(int(r[0]), *map(float, r[1:5])) for r in rows]
            if not boxes:
                continue
            per[(src, boxes[0][0])].append(("gc", sp, YOLO / "images" / sp / f"{lp.stem}.jpg", boxes))
    for k, lst in sorted(per.items()):
        rng.shuffle(lst)
        jobs += lst[: args.per_source_group]
    print(f"{len(jobs)} ảnh nguồn", flush=True)

    st = Counter()
    with Pool(args.workers) as pool:
        for i, res in enumerate(pool.imap_unordered(run, jobs, chunksize=8), 1):
            st.update(res)
            if i % 500 == 0:
                print(f"{i}/{len(jobs)}", flush=True)
    for sp in ("train", "val"):
        print(sp, {g: st[(sp, g)] for g in GROUPS})


if __name__ == "__main__":
    main()
