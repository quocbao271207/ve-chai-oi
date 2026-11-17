#!/usr/bin/env bash
# Dựng dataset bản 2 (yolo6 + ảnh đống ghép) NGAY TRÊN COLAB từ các nguồn công khai.
# Giống build_dataset.sh nhưng dùng python hệ thống và huggingface_hub (không cần node).
# Chạy từ thư mục gốc dự án (/content/VeChaiOi):  bash ml/scripts/build_colab.sh
set -euo pipefail
export PYTHONUTF8=1
PY=python
RAW=ml/datasets/raw
mkdir -p "$RAW"

echo "== 1/7 TACO"
$PY ml/scripts/download_taco.py --unofficial --small --workers 32
$PY ml/scripts/taco_to_yolo.py --ann annotations.json annotations_unofficial.json --max-side 640

echo "== 2/7 Drinking Waste"
mkdir -p "$RAW/drinking_waste"
# Tải ẩn danh từ Kaggle API bị chặn trên Colab (trả về file hỏng) -> dùng kagglehub (có sẵn trên Colab).
[ -d "$RAW/drinking_waste/extracted" ] || {
  P=$($PY -c 'import kagglehub; print(kagglehub.dataset_download("arkadiyhacks/drinking-waste-classification"))' | tail -1)
  ln -s "$P" "$RAW/drinking_waste/extracted"
}
[ -d "$RAW/drinking_waste/extracted/Images_of_Waste/YOLO_imgs" ] || { echo "Thiếu Drinking Waste"; exit 1; }
$PY ml/scripts/drinking_waste_to_yolo.py --src "$RAW/drinking_waste/extracted/Images_of_Waste/YOLO_imgs" --per-class 600 --max-side 640

echo "== 3/7 Garbage Object Detection"
mkdir -p "$RAW/garbage_hf/ex"
for s in train valid test; do
  [ -d "$RAW/garbage_hf/ex/$s" ] || {
    curl -sSL --retry 3 -o "$RAW/garbage_hf/$s.zip" "https://huggingface.co/datasets/keremberke/garbage-object-detection/resolve/main/data/$s.zip"
    unzip -q -o "$RAW/garbage_hf/$s.zip" -d "$RAW/garbage_hf/ex/$s" && rm "$RAW/garbage_hf/$s.zip"
  }
done
$PY ml/scripts/coco_to_yolo.py --src "$RAW/garbage_hf/ex" --map "cardboard=carton,glass=glass,paper=paper" --drop "metal,plastic" --prefix gb_ --limit 3500
$PY ml/scripts/dedupe_nested.py --prefix gb_

echo "== 4/7 GIZ e-waste"
$PY - <<'EOF'
from huggingface_hub import snapshot_download
snapshot_download(repo_id="GIZ/e-waste-dataset-yolo-labels", repo_type="dataset",
                  allow_patterns=["YOLO with Pictures/*"], local_dir="ml/datasets/raw/giz_ewaste", max_workers=16)
EOF
$PY ml/scripts/yolo_remap.py --src "$RAW/giz_ewaste/YOLO with Pictures" \
  --map "0=ewaste,1=metal,2=ewaste,3=ewaste,4=ewaste,5=ewaste,6=ewaste" --drop-ids 7 --prefix giz_ --transpose

echo "== 5/7 Open Images V7"
$PY ml/scripts/openimages_subset.py --per-class 300 --workers 32 --classes \
  "Mobile phone=ewaste,Computer keyboard=ewaste,Computer mouse=ewaste,Remote control=ewaste,Calculator=ewaste,Headphones=ewaste,Mechanical fan=ewaste,Tablet computer=ewaste,Telephone=ewaste,Frying pan=metal,Wok=metal,Pressure cooker=metal"

echo "== 6/7 Làm sạch"
$PY ml/scripts/sanitize_labels.py
rm -f ml/datasets/yolo/labels/*.cache

echo "== 7/7 Bản 2: 6 nhóm + ảnh đống nhiều vật"
cd ml/scripts
$PY make_groups.py
$PY make_cutouts.py --workers 4
$PY make_piles.py --train 3000 --val 300
rm -f ../datasets/yolo6/labels/*.cache
echo "== XONG"
