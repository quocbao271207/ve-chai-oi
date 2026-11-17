#!/usr/bin/env bash
# Dựng lại toàn bộ dataset ml/datasets/yolo của model vechai-yolo bản 1 (xem ml/DATASETS.md).
# Chạy từ thư mục gốc dự án:  bash ml/scripts/build_dataset.sh
# Cần: ml/.venv có ultralytics (xem ml/requirements.txt), curl, unzip, node. Tổng tải ~12 GB, đĩa trống ≥25 GB.
set -euo pipefail
export PYTHONUTF8=1
PY=ml/.venv/Scripts/python.exe; [ -x "$PY" ] || PY=ml/.venv/bin/python
RAW=ml/datasets/raw
mkdir -p "$RAW"

echo "== 1. TACO (chính thức + cộng đồng, ảnh 640px từ Flickr)"
$PY ml/scripts/download_taco.py --unofficial --small --workers 16
$PY ml/scripts/taco_to_yolo.py --ann annotations.json annotations_unofficial.json --max-side 640

echo "== 2. Drinking Waste (Kaggle, CC0) — 600 ảnh/lớp"
mkdir -p "$RAW/drinking_waste"
[ -d "$RAW/drinking_waste/extracted" ] || {
  curl -sSL --retry 3 -o "$RAW/drinking_waste/archive.zip" "https://www.kaggle.com/api/v1/datasets/download/arkadiyhacks/drinking-waste-classification"
  unzip -q -o "$RAW/drinking_waste/archive.zip" -d "$RAW/drinking_waste/extracted" && rm "$RAW/drinking_waste/archive.zip"
}
$PY ml/scripts/drinking_waste_to_yolo.py --src "$RAW/drinking_waste/extracted/Images_of_Waste/YOLO_imgs" --per-class 600 --max-side 640

echo "== 3. Garbage Object Detection (Hugging Face, CC BY 4.0)"
mkdir -p "$RAW/garbage_hf/ex"
for s in train valid test; do
  [ -d "$RAW/garbage_hf/ex/$s" ] || {
    curl -sSL --retry 3 -o "$RAW/garbage_hf/$s.zip" "https://huggingface.co/datasets/keremberke/garbage-object-detection/resolve/main/data/$s.zip"
    unzip -q -o "$RAW/garbage_hf/$s.zip" -d "$RAW/garbage_hf/ex/$s" && rm "$RAW/garbage_hf/$s.zip"
  }
done
$PY ml/scripts/coco_to_yolo.py --src "$RAW/garbage_hf/ex" --map "cardboard=carton,glass=glass,paper=paper" --drop "metal,plastic" --prefix gb_ --limit 3500
$PY ml/scripts/dedupe_nested.py --prefix gb_

echo "== 4. GIZ e-waste (Hugging Face, CC BY 4.0)"
node ml/scripts/download_hf_files.mjs GIZ/e-waste-dataset-yolo-labels "$RAW/giz_ewaste" "YOLO with Pictures/"
$PY ml/scripts/yolo_remap.py --src "$RAW/giz_ewaste/YOLO with Pictures" \
  --map "0=ewaste,1=metal,2=ewaste,3=ewaste,4=ewaste,5=ewaste,6=ewaste" --drop-ids 7 --prefix giz_ --transpose

echo "== 5. Open Images V7 (validation + test)"
$PY ml/scripts/openimages_subset.py --per-class 300 --classes \
  "Mobile phone=ewaste,Computer keyboard=ewaste,Computer mouse=ewaste,Remote control=ewaste,Calculator=ewaste,Headphones=ewaste,Mechanical fan=ewaste,Tablet computer=ewaste,Telephone=ewaste,Frying pan=metal,Wok=metal,Pressure cooker=metal"

echo "== 6. Làm sạch + thống kê"
$PY ml/scripts/sanitize_labels.py
rm -f ml/datasets/yolo/labels/*.cache
$PY ml/scripts/dataset_stats.py

echo "== 7. Bản 2: gộp 6 nhóm giá + lọc nhãn bẩn -> ml/datasets/yolo6"
(cd ml/scripts && ../../$PY make_groups.py)
echo "== 8. Tách vật (polygon TACO + GrabCut) rồi ghép 3.300 ảnh đống nhiều vật"
(cd ml/scripts && ../../$PY make_cutouts.py && ../../$PY make_piles.py --train 3000 --val 300)
rm -f ml/datasets/yolo6/labels/*.cache
