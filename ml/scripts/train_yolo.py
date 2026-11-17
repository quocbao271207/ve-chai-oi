"""Fine-tune YOLO11n trên ml/data.yaml rồi export ONNX/TFLite cho on-device.

    python ml/scripts/train_yolo.py                          # mặc định: yolo11n.pt, 100 epoch, 640px
    python ml/scripts/train_yolo.py --epochs 3 --fraction 0.1  # chạy thử nhanh
    python ml/scripts/train_yolo.py --export-only runs/vechai/yolo11n/weights/best.pt --int8

Gợi ý: GPU 6–8 GB chạy batch 16 @640 thoải mái; CPU chỉ nên dùng để chạy thử.
"""
from __future__ import annotations

import argparse
from pathlib import Path

import yaml

from common import ML_DIR


def resolved_data_yaml(data: Path) -> Path:
    """Ghi bản sao data.yaml với `path` tuyệt đối (ultralytics hiểu path tương đối theo datasets_dir)."""
    cfg = yaml.safe_load(data.read_text(encoding="utf-8"))
    p = Path(cfg.get("path", "."))
    cfg["path"] = str((p if p.is_absolute() else data.parent / p).resolve())
    out = data.parent / "runs" / "data.resolved.yaml"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(yaml.safe_dump(cfg, allow_unicode=True, sort_keys=False), encoding="utf-8")
    return out


def export(weights: Path, imgsz: int, int8: bool, data: Path, formats: list[str]) -> None:
    from ultralytics import YOLO

    model = YOLO(str(weights))
    for fmt in formats:
        kw = dict(format=fmt, imgsz=imgsz)
        if fmt == "onnx":
            kw.update(simplify=True, opset=12, dynamic=False)
        if fmt == "tflite":
            # int8 cần data để hiệu chỉnh (calibration); float16 nhẹ và an toàn hơn nếu int8 tụt mAP
            kw.update(int8=int8, half=not int8, data=str(data))
        try:
            print(f"Export {fmt}: {model.export(**kw)}")
        except Exception as e:  # noqa: BLE001 – tflite cần tensorflow, có thể chưa cài
            print(f"[bỏ qua] export {fmt} lỗi: {e}")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--data", type=Path, default=ML_DIR / "data.yaml")
    ap.add_argument("--model", default="yolo11n.pt", help="checkpoint COCO-pretrained (tự tải lần đầu)")
    ap.add_argument("--epochs", type=int, default=100)
    ap.add_argument("--imgsz", type=int, default=640)
    ap.add_argument("--batch", type=int, default=16, help="-1 = tự chọn theo VRAM")
    ap.add_argument("--device", default=None, help="vd 0, cpu, mps")
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--fraction", type=float, default=1.0, help="dùng một phần dữ liệu để thử nhanh")
    ap.add_argument("--name", default="yolo11n")
    ap.add_argument("--export", default="onnx,tflite", help="danh sách định dạng, rỗng = không export")
    ap.add_argument("--int8", action="store_true", help="TFLite int8 (nhỏ/nhanh hơn, có thể giảm mAP)")
    ap.add_argument("--export-only", type=Path, default=None, help="chỉ export từ file .pt có sẵn")
    ap.add_argument("--time", type=float, default=None, help="giới hạn số giờ train (ghi đè --epochs, hợp với CPU)")
    ap.add_argument("--cache", default="disk", help="ram | disk | none — cache ảnh đã giải mã cho nhanh")
    ap.add_argument("--patience", type=int, default=30)
    ap.add_argument("--optimizer", default="SGD", help="SGD | AdamW | auto (auto có thể chọn MuSGD — rất chậm trên CPU)")
    ap.add_argument("--lr0", type=float, default=0.01)
    ap.add_argument("--close-mosaic", type=int, default=10, help="tắt mosaic ở N epoch cuối")
    ap.add_argument("--resume", action="store_true", help="train tiếp từ last.pt của --name")
    ap.add_argument("--threads", type=int, default=0, help="giới hạn số luồng CPU (vd 6 = ~50%% Ryzen 5 12 luồng); 0 = mặc định")
    ap.add_argument("--low-priority", action="store_true", help="hạ độ ưu tiên tiến trình để máy vẫn mượt")
    args = ap.parse_args()

    if args.threads:
        import torch
        import ultralytics.utils.torch_utils as tu

        tu.NUM_THREADS = args.threads  # ultralytics tự đặt lại torch.set_num_threads(8) khi train CPU
        torch.set_num_threads(args.threads)
    if args.low_priority:
        import psutil

        p = psutil.Process()
        p.nice(psutil.BELOW_NORMAL_PRIORITY_CLASS if hasattr(psutil, "BELOW_NORMAL_PRIORITY_CLASS") else 10)

    data = resolved_data_yaml(args.data)
    formats = [f for f in args.export.split(",") if f]
    if args.export_only:
        export(args.export_only, args.imgsz, args.int8, data, formats)
        return

    from ultralytics import YOLO

    if args.resume:
        last = ML_DIR / "runs" / "vechai" / args.name / "weights" / "last.pt"
        YOLO(str(last)).train(resume=True)
        return
    model = YOLO(args.model)
    model.train(
        time=args.time,
        cache=False if args.cache == "none" else args.cache,
        data=str(data),
        epochs=args.epochs,
        imgsz=args.imgsz,
        batch=args.batch,
        device=args.device,
        workers=args.workers,
        fraction=args.fraction,
        project=str(ML_DIR / "runs" / "vechai"),
        name=args.name,
        exist_ok=True,
        patience=args.patience,  # dừng sớm nếu mAP không tăng
        cos_lr=True,
        close_mosaic=args.close_mosaic,
        optimizer=args.optimizer,
        lr0=args.lr0,
        # Augment: ảnh đống ve chai chụp bằng điện thoại -> xoay nhẹ, đổi sáng; không lật dọc (chai có chiều).
        degrees=5.0,
        hsv_v=0.4,
        fliplr=0.5,
        flipud=0.0,
        mosaic=1.0,
        mixup=0.1,
        max_det=500,          # đống ve chai có thể rất nhiều vật
        seed=0,
        plots=True,
    )
    best = Path(model.trainer.best)
    print(f"Best weights: {best}")
    metrics = YOLO(str(best)).val(data=str(data), imgsz=args.imgsz, max_det=500)
    print(f"mAP50-95={metrics.box.map:.3f}  mAP50={metrics.box.map50:.3f}")
    if formats:
        export(best, args.imgsz, args.int8, data, formats)


if __name__ == "__main__":
    main()
