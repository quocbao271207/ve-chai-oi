"""Xem nhanh ảnh trong yolo6 kèm khung nhãn: python preview_piles.py <glob> <out.jpg> [n]"""
import sys, random
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
from common import ML_DIR
from make_groups import GROUPS
VI = {"plastic": "Nhựa", "can": "Lon", "metal": "Sắt", "paper": "Giấy", "glass": "T.tinh", "ewaste": "Điện tử"}
COL = ["#2563eb", "#dc2626", "#4b5563", "#b45309", "#16a34a", "#db2777"]
Y = ML_DIR / "datasets" / "yolo6"
pat, out = sys.argv[1], Path(sys.argv[2]); n = int(sys.argv[3]) if len(sys.argv) > 3 else 8
imgs = sorted(Y.glob(f"images/*/{pat}")); random.seed(1); imgs = random.sample(imgs, min(n, len(imgs)))
T = 400; cols = 4; rows = (len(imgs) + cols - 1) // cols
S = Image.new("RGB", (cols * T, rows * T), "white"); F = ImageFont.truetype("C:/Windows/Fonts/segoeuib.ttf", 13)
for k, p in enumerate(imgs):
    im = Image.open(p).convert("RGB"); im.thumbnail((T, T)); d = ImageDraw.Draw(im)
    lp = Y / "labels" / p.parent.name / (p.stem + ".txt")
    for ln in lp.read_text().split("\n"):
        q = ln.split()
        if len(q) != 5: continue
        c, cx, cy, w, h = int(q[0]), *map(float, q[1:])
        x1, y1, x2, y2 = (cx - w / 2) * im.width, (cy - h / 2) * im.height, (cx + w / 2) * im.width, (cy + h / 2) * im.height
        d.rectangle([x1, y1, x2, y2], outline=COL[c], width=2); d.text((x1 + 2, y1), VI[GROUPS[c]], fill=COL[c], font=F, stroke_width=2, stroke_fill="white")
    S.paste(im, ((k % cols) * T, (k // cols) * T))
out.parent.mkdir(parents=True, exist_ok=True); S.save(out, quality=85); print(out)
