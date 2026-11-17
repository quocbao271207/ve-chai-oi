"""Đo khả năng ĐẾM của model trên tập val (bản 2, 6 nhóm), tách riêng ảnh nhiều vật.

    python ml/scripts/eval_count.py --weights ml/runs/vechai/vechai6/weights/best.pt --conf 0.25

Báo cáo theo 3 tập con:
  - real_1-4   : ảnh thật có 1–4 vật
  - real_5+    : ảnh thật có ≥5 vật (TACO, Garbage… – đống thật duy nhất có trong dữ liệu công khai)
  - pile       : ảnh đống ghép (make_piles.py, 5–25 vật)
Chỉ số: MAE số vật/ảnh, % ảnh đếm đúng ±10% (tối thiểu ±1 vật), sai số đếm theo nhóm, tỉ lệ đếm thiếu.
"""
from __future__ import annotations

import argparse
import json
from collections import defaultdict
from pathlib import Path

from common import ML_DIR
from make_groups import GROUPS, OLD2NEW


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--weights", type=Path, required=True)
    ap.add_argument("--data", type=Path, default=ML_DIR / "datasets" / "yolo6")
    ap.add_argument("--imgsz", type=int, default=416)
    ap.add_argument("--conf", type=float, default=0.25)
    ap.add_argument("--iou", type=float, default=0.5)
    ap.add_argument("--out", type=Path, default=None)
    ap.add_argument("--old", action="store_true", help="model bản 1 (10 lớp): quy đổi dự đoán sang 6 nhóm để so sánh")
    args = ap.parse_args()
    from ultralytics import YOLO

    model = YOLO(str(args.weights))
    imgs = sorted((args.data / "images" / "val").glob("*.jpg"))
    rows = []
    for i in range(0, len(imgs), 32):
        batch = imgs[i : i + 32]
        for p, r in zip(batch, model.predict([str(x) for x in batch], imgsz=args.imgsz, conf=args.conf, iou=args.iou, verbose=False, max_det=300)):
            pred = defaultdict(int)
            for c in r.boxes.cls.tolist():
                c = int(c)
                if args.old:
                    if c not in OLD2NEW:
                        continue
                    c = OLD2NEW[c]
                pred[c] += 1
            gt = defaultdict(int)
            lp = args.data / "labels" / "val" / f"{p.stem}.txt"
            for ln in lp.read_text(encoding="utf-8").splitlines() if lp.exists() else []:
                if ln.strip():
                    gt[int(ln.split()[0])] += 1
            n = sum(gt.values())
            subset = "pile" if p.stem.startswith("pile_") else ("real_5+" if n >= 5 else "real_1-4" if n else "empty")
            rows.append((subset, dict(gt), dict(pred)))
        print(f"{min(i + 32, len(imgs))}/{len(imgs)}", end="\r", flush=True)

    report = {}
    for subset in ("real_1-4", "real_5+", "pile"):
        R = [r for r in rows if r[0] == subset]
        if not R:
            continue
        err, ok, under, tot_gt, tot_pred = 0, 0, 0, 0, 0
        per = defaultdict(lambda: [0, 0])  # abs err, gt
        for _, gt, pred in R:
            g, q = sum(gt.values()), sum(pred.values())
            err += abs(g - q)
            ok += abs(g - q) <= max(1, round(0.1 * g))
            under += q < g
            tot_gt += g
            tot_pred += q
            for c in range(len(GROUPS)):
                per[GROUPS[c]][0] += abs(gt.get(c, 0) - pred.get(c, 0))
                per[GROUPS[c]][1] += gt.get(c, 0)
        report[subset] = {
            "images": len(R),
            "avg_objects": round(tot_gt / len(R), 1),
            "MAE": round(err / len(R), 2),
            "within_10pct": round(100 * ok / len(R), 1),
            "undercount_pct": round(100 * under / len(R), 1),
            "pred_over_gt": round(tot_pred / max(1, tot_gt), 3),
            "per_group_rel_err": {g: round(e / max(1, n), 3) for g, (e, n) in per.items() if n},
        }
    print()
    print(json.dumps(report, ensure_ascii=False, indent=2))
    if args.out:
        args.out.parent.mkdir(parents=True, exist_ok=True)
        args.out.write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")


if __name__ == "__main__":
    main()
