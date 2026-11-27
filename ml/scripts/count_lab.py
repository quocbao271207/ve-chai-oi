"""Phòng thí nghiệm ĐẾM: chạy model MỘT lần ở ngưỡng thấp, lưu mọi box, rồi quét offline.

Bước 1 – lưu dự đoán (chậm, chạy một lần cho mỗi cấu hình suy luận):
    python ml/scripts/count_lab.py dump --weights W.pt --mode full --imgsz 416
    python ml/scripts/count_lab.py dump --weights W.pt --mode full --imgsz 640
    python ml/scripts/count_lab.py dump --weights W.pt --mode tile --imgsz 416      # cả ảnh + lưới 2×2 chồng 25%

Bước 2 – quét (nhanh, không chạy model):
    python ml/scripts/count_lab.py sweep runs/countlab/*.json

Chỉ số chính giống eval_count.py: % ảnh có TỔNG số vật lệch ≤ max(1, round(10% × gt)).
Sweep chia val làm 2 nửa cố định (theo hash tên ảnh): chọn ngưỡng/hiệu chỉnh trên nửa A,
báo kết quả trên nửa B — tránh "chọn tham số trên chính tập đo".
"""
from __future__ import annotations

import argparse
import hashlib
import json
from collections import defaultdict
from pathlib import Path

import numpy as np

from common import ML_DIR

DATA = ML_DIR / "datasets" / "yolo6"
OUT = ML_DIR / "runs" / "countlab"


def subset_of(stem: str, n: int) -> str:
    return "pile" if stem.startswith("pile_") else ("real_5+" if n >= 5 else "real_1-4" if n else "empty")


def half_of(stem: str) -> str:
    return "A" if int(hashlib.md5(stem.encode()).hexdigest(), 16) % 2 == 0 else "B"


def gt_counts(stem: str, split: str = "val") -> dict[int, int]:
    gt: dict[int, int] = defaultdict(int)
    lp = DATA / "labels" / split / f"{stem}.txt"
    for ln in lp.read_text(encoding="utf-8").splitlines() if lp.exists() else []:
        if ln.strip():
            gt[int(ln.split()[0])] += 1
    return dict(gt)


def nms(boxes: np.ndarray, scores: np.ndarray, cls: np.ndarray, iou: float, agnostic: bool) -> np.ndarray:
    """NMS thuần numpy (boxes xyxy pixel ảnh gốc). Trả chỉ số giữ lại."""
    order = scores.argsort()[::-1]
    keep: list[int] = []
    area = (boxes[:, 2] - boxes[:, 0]).clip(0) * (boxes[:, 3] - boxes[:, 1]).clip(0)
    while order.size:
        i = order[0]
        keep.append(i)
        rest = order[1:]
        xx1 = np.maximum(boxes[i, 0], boxes[rest, 0])
        yy1 = np.maximum(boxes[i, 1], boxes[rest, 1])
        xx2 = np.minimum(boxes[i, 2], boxes[rest, 2])
        yy2 = np.minimum(boxes[i, 3], boxes[rest, 3])
        inter = (xx2 - xx1).clip(0) * (yy2 - yy1).clip(0)
        ov = inter / (area[i] + area[rest] - inter + 1e-9)
        same = np.ones_like(ov, bool) if agnostic else cls[rest] == cls[i]
        order = rest[~((ov > iou) & same)]
    return np.array(keep, dtype=int)


def dump(args: argparse.Namespace) -> None:
    from ultralytics import YOLO

    model = YOLO(str(args.weights))
    imgs = sorted((DATA / "images" / args.split).glob("*.jpg"))
    if args.sample:
        import random

        imgs = sorted(random.Random(0).sample(imgs, min(args.sample, len(imgs))))
    if args.limit:
        imgs = imgs[: args.limit]
    rows = []
    for k, p in enumerate(imgs):
        crops = [(0, 0, None, None)]
        if args.mode == "zoom":
            # Lần 1 trên cả ảnh; nếu thấy ≥3 vật → cắt MỘT vùng bao cả đống (+lề) và chạy lại ở cùng imgsz.
            from PIL import Image

            im = Image.open(p).convert("RGB")
            W, H = im.size
            r0 = model.predict(str(p), imgsz=args.imgsz, conf=args.conf, iou=0.7, verbose=False, max_det=600)[0]
            b0 = r0.boxes.xyxy.cpu().numpy() if len(r0.boxes) else np.zeros((0, 4))
            s0 = r0.boxes.conf.cpu().numpy() if len(r0.boxes) else np.zeros(0)
            c0 = r0.boxes.cls.cpu().numpy().astype(int) if len(r0.boxes) else np.zeros(0, int)
            m = s0 >= 0.15
            zoom = None
            if m.sum() >= 3:
                x1, y1 = b0[m, 0].min(), b0[m, 1].min()
                x2, y2 = b0[m, 2].max(), b0[m, 3].max()
                mx, my = 0.12 * (x2 - x1), 0.12 * (y2 - y1)
                x1, y1, x2, y2 = max(0, x1 - mx), max(0, y1 - my), min(W, x2 + mx), min(H, y2 + my)
                if (x2 - x1) * (y2 - y1) < 0.7 * W * H:  # đống chiếm phần nhỏ ảnh mới đáng zoom
                    zoom = (int(x1), int(y1), int(x2 - x1), int(y2 - y1))
            rows.append({"stem": p.stem, "gt": gt_counts(p.stem, args.split), "full": {"boxes": b0.round(1).tolist(), "scores": s0.round(4).tolist(), "cls": c0.tolist()}, "zoom_box": zoom, "boxes": [], "scores": [], "cls": [], "tiled": False})
            if zoom:
                x0, y0, w, h = zoom
                r = model.predict(im.crop((x0, y0, x0 + w, y0 + h)), imgsz=args.imgsz, conf=args.conf, iou=0.7, verbose=False, max_det=600)[0]
                if len(r.boxes):
                    b = r.boxes.xyxy.cpu().numpy()
                    b[:, [0, 2]] += x0
                    b[:, [1, 3]] += y0
                    rows[-1].update(boxes=b.round(1).tolist(), scores=r.boxes.conf.cpu().numpy().round(4).tolist(), cls=r.boxes.cls.cpu().numpy().astype(int).tolist())
            else:
                rows[-1].update(rows[-1]["full"])
            if k % 50 == 0:
                print(f"{k}/{len(imgs)}", end="\r", flush=True)
            continue
        if args.mode == "tile":
            from PIL import Image

            W, H = Image.open(p).size
            ov = 0.25
            tw, th = W / (2 - ov), H / (2 - ov)
            crops += [(int(gx * tw * (1 - ov)), int(gy * th * (1 - ov)), int(tw), int(th)) for gy in range(2) for gx in range(2)]
        B, S, C = [], [], []
        if args.mode == "tile":
            from PIL import Image

            im = Image.open(p).convert("RGB")
        for x0, y0, w, h in crops:
            src = str(p) if w is None else im.crop((x0, y0, x0 + w, y0 + h))
            r = model.predict(src, imgsz=args.imgsz, conf=args.conf, iou=0.7, augment=args.tta, verbose=False, max_det=600)[0]
            if len(r.boxes):
                b = r.boxes.xyxy.cpu().numpy()
                b[:, [0, 2]] += x0
                b[:, [1, 3]] += y0
                B.append(b)
                S.append(r.boxes.conf.cpu().numpy())
                C.append(r.boxes.cls.cpu().numpy().astype(int))
        gt = gt_counts(p.stem, args.split)
        rows.append(
            {
                "stem": p.stem,
                "gt": gt,
                "boxes": np.concatenate(B).round(1).tolist() if B else [],
                "scores": np.concatenate(S).round(4).tolist() if S else [],
                "cls": np.concatenate(C).tolist() if C else [],
                "tiled": args.mode == "tile",
            }
        )
        if k % 50 == 0:
            print(f"{k}/{len(imgs)}", end="\r", flush=True)
    OUT.mkdir(parents=True, exist_ok=True)
    tag = args.tag or f"{Path(args.weights).parent.parent.name}_{args.mode}{args.imgsz}{'_tta' if args.tta else ''}"
    out = OUT / f"{tag}.json"
    out.write_text(json.dumps({"weights": str(args.weights), "mode": args.mode, "imgsz": args.imgsz, "rows": rows}))
    print(f"\nĐã lưu {out} ({len(rows)} ảnh)")


def counts(row: dict, conf: float, iou: float, agnostic: bool) -> int:
    if not row["scores"]:
        return 0
    s = np.array(row["scores"])
    m = s >= conf
    if not m.any():
        return 0
    b, c = np.array(row["boxes"])[m], np.array(row["cls"])[m]
    if row["tiled"] or agnostic:
        return len(nms(b, s[m], c, iou, agnostic))
    return int(m.sum())


def score(pairs: list[tuple[int, int]]) -> float:
    return 100 * sum(abs(g - q) <= max(1, round(0.1 * g)) for g, q in pairs) / max(1, len(pairs))


def sweep(args: argparse.Namespace) -> None:
    report = {}
    for f in args.files:
        d = json.loads(Path(f).read_text())
        rows = [r for r in d["rows"] if sum(r["gt"].values()) > 0]
        for r in rows:
            r["n"] = sum(r["gt"].values())
            r["sub"] = subset_of(r["stem"], r["n"])
            r["half"] = half_of(r["stem"])
        best = None
        grid = [(c, i, a) for c in np.arange(0.05, 0.56, 0.05).round(2) for i in (0.45, 0.6, 0.7) for a in (False, True)]
        cache: dict[tuple, list[int]] = {}
        for c, i, a in grid:
            q = [counts(r, c, i, a) for r in rows]
            cache[(c, i, a)] = q
            sA = score([(r["n"], x) for r, x in zip(rows, q) if r["half"] == "A"])
            if best is None or sA > best[0]:
                best = (sA, (c, i, a))
        # Ngưỡng riêng theo "độ đông" dự đoán: ảnh model thấy ≥T vật dùng conf thấp hơn (vật nhỏ, che khuất)
        (c0, i0, a0) = best[1]
        best2 = (best[0], (c0, c0, 99, i0, a0))
        for T in (3, 4, 5, 6, 8):
            for c_hi in np.arange(0.05, c0 + 0.001, 0.05).round(2):
                q = []
                for r, x in zip(rows, cache[(c0, i0, a0)]):
                    q.append(counts(r, c_hi, i0, a0) if x >= T else x)
                sA = score([(r["n"], x) for r, x in zip(rows, q) if r["half"] == "A"])
                if sA > best2[0]:
                    best2 = (sA, (c0, c_hi, T, i0, a0))
        c0, c_hi, T, i0, a0 = best2[1]
        final = [counts(r, c_hi, i0, a0) if x >= T else x for r, x in zip(rows, cache[(c0, i0, a0)])]
        # Hiệu chỉnh tuyến tính số đếm cho ảnh đông (đếm thiếu có hệ thống): q' = round(q × k) khi q ≥ T2
        best3 = (best2[0], (1.0, 99))
        for T2 in (4, 5, 6, 8, 10):
            for k in np.arange(1.0, 1.81, 0.05).round(2):
                q = [round(x * k) if x >= T2 else x for x in final]
                sA = score([(r["n"], x) for r, x in zip(rows, q) if r["half"] == "A"])
                if sA > best3[0]:
                    best3 = (sA, (k, T2))
        k, T2 = best3[1]
        cal = [round(x * k) if x >= T2 else x for x in final]
        res = {"chosen_on_half_A": {"conf": c0, "conf_dense": c_hi, "dense_T": T, "iou": i0, "agnostic": a0, "scale": k, "scale_T": T2}}
        for name, q in (("base(conf only)", cache[(c0, i0, a0)]), ("+dense conf", final), ("+calibration", cal)):
            out = {}
            for sub in ("real_1-4", "real_5+", "pile", "ALL"):
                pairs = [(r["n"], x) for r, x in zip(rows, q) if r["half"] == "B" and (sub == "ALL" or r["sub"] == sub)]
                out[sub] = f"{score(pairs):.1f}% (n={len(pairs)})"
            res[name] = out
        report[Path(f).stem] = res
        print(json.dumps({Path(f).stem: res}, ensure_ascii=False, indent=2))
    if args.out:
        Path(args.out).write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding="utf-8")


def app_count(row: dict, conf: float = 0.15, dense_conf: float = 0.10, dense_t: int = 3, iou: float = 0.45) -> int:
    """Đúng hậu xử lý của app (src/lib/localDetect.ts): NMS không phân lớp; ảnh đông vật → ngưỡng thấp hơn."""
    q = counts(row, conf, iou, True)
    return counts(row, dense_conf, iou, True) if q >= dense_t else q


def appeval(args: argparse.Namespace) -> None:
    for f in args.files:
        rows = [r for r in json.loads(Path(f).read_text())["rows"] if sum(r["gt"].values()) > 0]
        out = {}
        for sub in ("real_1-4", "real_5+", "pile", "ALL"):
            pairs = [(n, app_count(r)) for r in rows for n in [sum(r["gt"].values())] if sub == "ALL" or subset_of(r["stem"], n) == sub]
            out[sub] = round(score(pairs), 1)
        print(Path(f).stem, json.dumps(out))


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    sp = ap.add_subparsers(dest="cmd", required=True)
    e = sp.add_parser("appeval", help="chấm bằng đúng hậu xử lý của app")
    e.add_argument("files", nargs="+")
    d = sp.add_parser("dump")
    d.add_argument("--weights", type=Path, required=True)
    d.add_argument("--mode", choices=["full", "tile", "zoom"], default="full")
    d.add_argument("--imgsz", type=int, default=416)
    d.add_argument("--conf", type=float, default=0.05)
    d.add_argument("--tta", action="store_true")
    d.add_argument("--limit", type=int, default=0)
    d.add_argument("--split", default="val", choices=["val", "train"])
    d.add_argument("--sample", type=int, default=0, help="lấy ngẫu nhiên N ảnh (cố định seed)")
    d.add_argument("--tag", default="")
    s = sp.add_parser("sweep")
    s.add_argument("files", nargs="+")
    s.add_argument("--out", default="")
    args = ap.parse_args()
    {"dump": dump, "sweep": sweep, "appeval": appeval}[args.cmd](args)


if __name__ == "__main__":
    main()
