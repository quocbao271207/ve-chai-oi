"""Đưa model đã train vào app: export ONNX (nếu cần), chép vào public/models/ và ghi metadata.

    python ml/scripts/publish_model.py --weights ml/runs/vechai/vechai416/weights/best.pt --imgsz 416

Tạo ra:
  public/models/vechai-yolo.onnx   – model cho onnxruntime-web (src/lib/localDetect.ts)
  public/models/vechai-yolo.json   – {imgsz, names, conf, iou, version, metrics, perClass}
"""
from __future__ import annotations

import argparse
import json
import shutil
import time
from pathlib import Path

from common import CLASSES, ML_DIR
from make_groups import GROUPS

# Nhóm của model bản 2 -> loại phế liệu trong app (src/lib/materials.ts) dùng để tính giá.
GROUP_MATERIAL = {"plastic": "pet", "can": "can", "metal": "metal", "paper": "carton", "glass": "glass", "ewaste": "ewaste"}

PUBLIC = ML_DIR.parent / "public" / "models"


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--weights", type=Path, required=True)
    ap.add_argument("--imgsz", type=int, default=416)
    ap.add_argument("--conf", type=float, default=0.3, help="ngưỡng tin cậy mặc định trong app")
    ap.add_argument("--iou", type=float, default=0.5)
    ap.add_argument("--data", type=Path, default=ML_DIR / "runs" / "data.resolved.yaml")
    ap.add_argument("--no-val", action="store_true", help="bỏ qua bước đánh giá trên tập val")
    args = ap.parse_args()

    from ultralytics import YOLO

    model = YOLO(str(args.weights))
    names = [model.names[i] for i in range(len(model.names))]
    assert names in (CLASSES, GROUPS), f"lớp của model {names} không khớp CLASSES hay GROUPS"

    meta: dict = {
        "imgsz": args.imgsz,
        "names": names,
        "conf": args.conf,
        "iou": args.iou,
        "version": time.strftime("%Y-%m-%d") + "-" + args.weights.parent.parent.name,
    }
    if names == GROUPS:
        meta["material"] = GROUP_MATERIAL
    if not args.no_val:
        data = args.data
        m = model.val(data=str(data), imgsz=args.imgsz, batch=16, workers=2, plots=False, verbose=False)
        meta["metrics"] = {"mAP50": round(float(m.box.map50), 4), "mAP50_95": round(float(m.box.map), 4),
                           "precision": round(float(m.box.mp), 4), "recall": round(float(m.box.mr), 4)}
        per = {}
        for i, c in enumerate(m.box.ap_class_index):
            per[names[int(c)]] = {"AP50": round(float(m.box.ap50[i]), 4), "AP50_95": round(float(m.box.ap[i]), 4)}
        meta["perClass"] = per

    onnx = args.weights.with_suffix(".onnx")
    if not onnx.exists() or onnx.stat().st_mtime < args.weights.stat().st_mtime:
        onnx = Path(model.export(format="onnx", imgsz=args.imgsz, simplify=True, opset=12, dynamic=False))
    PUBLIC.mkdir(parents=True, exist_ok=True)
    shutil.copyfile(onnx, PUBLIC / "vechai-yolo.onnx")
    (PUBLIC / "vechai-yolo.json").write_text(json.dumps(meta, ensure_ascii=False, indent=2), encoding="utf-8")
    size = (PUBLIC / "vechai-yolo.onnx").stat().st_size / 1e6
    print(f"Đã xuất {PUBLIC / 'vechai-yolo.onnx'} ({size:.1f} MB)")
    print(json.dumps(meta, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
