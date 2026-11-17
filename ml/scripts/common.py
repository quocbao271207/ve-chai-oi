"""Tiện ích dùng chung cho các script trong ml/scripts. Shared helpers."""
from __future__ import annotations

import hashlib
from pathlib import Path

ML_DIR = Path(__file__).resolve().parents[1]          # .../VeChaiOi/ml
CLASS_MAP = ML_DIR / "class_map.yaml"
CLASSES = ["pet", "can", "glass", "carton", "paper", "hdpe", "metal", "ewaste", "tetra", "battery"]
IMG_EXTS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def load_class_map(path: Path = CLASS_MAP) -> dict:
    import yaml  # pyyaml

    with open(path, encoding="utf-8") as f:
        cfg = yaml.safe_load(f)
    names = [cfg["classes"][i] for i in range(len(cfg["classes"]))]
    assert names == CLASSES, f"class_map.yaml classes {names} != {CLASSES}"
    return cfg


def split_of(key: str, val_frac: float) -> str:
    """Chia train/val cố định theo hash tên file (chạy lại vẫn ra cùng kết quả)."""
    h = int(hashlib.md5(key.encode("utf-8")).hexdigest()[:8], 16) / 0xFFFFFFFF
    return "val" if h < val_frac else "train"


def save_image(src: Path, dst: Path, max_side: int = 0, transpose: bool = True) -> tuple[int, int]:
    """Lưu ảnh JPEG không EXIF/GPS (tuỳ chọn xoay theo EXIF), thu nhỏ cạnh dài nếu cần. Returns (w, h)."""
    from PIL import Image, ImageOps

    dst.parent.mkdir(parents=True, exist_ok=True)
    with Image.open(src) as im:
        im = (ImageOps.exif_transpose(im) if transpose else im).convert("RGB")
        if max_side and max(im.size) > max_side:
            im.thumbnail((max_side, max_side))
        im.save(dst, "JPEG", quality=92)
        return im.size


def label_path_for(img: Path) -> Path:
    """Quy ước ultralytics: .../images/x.jpg -> .../labels/x.txt (nếu không có 'images' thì cùng thư mục)."""
    parts = list(img.parts)
    for i in range(len(parts) - 1, -1, -1):
        if parts[i] == "images":
            parts[i] = "labels"
            return Path(*parts).with_suffix(".txt")
    return img.with_suffix(".txt")
