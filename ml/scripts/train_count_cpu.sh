#!/usr/bin/env bash
# Huấn luyện TIẾP vechai6 trên CPU để tăng khả năng ĐẾM (chạy nền qua đêm):
#   - học tiếp từ best.pt (đã 13 epoch, mAP vẫn đang tăng khi dừng)
#   - 416px như bản đang chạy trong app, NMS iou cao hơn lúc val cho vật chồng nhau
#   - tự chạy lại từ last.pt nếu bị dừng (hết RAM…)
#   bash ml/scripts/train_count_cpu.sh [số_epoch] [số_luồng] [imgsz] [model_khởi_đầu] [tên_run]
cd "$(dirname "$0")/.."
EPOCHS=${1:-15}
THREADS=${2:-10}
IMGSZ=${3:-416}
START=${4:-runs/vechai/vechai6/weights/best.pt}
NAME=${5:-vechai6_count}
export OMP_NUM_THREADS=$THREADS MKL_NUM_THREADS=$THREADS PYTHONUTF8=1 PYTHONIOENCODING=utf-8
PY=.venv/Scripts/python.exe; [ -x "$PY" ] || PY=.venv/bin/python
for try in $(seq 1 20); do
  LAST=runs/vechai/$NAME/weights/last.pt
  if [ -f "$LAST" ]; then
    cp "$LAST" "runs/vechai/${NAME}_start.pt"
    START=runs/vechai/${NAME}_start.pt
    NAME=${NAME}_c$try
  fi
  echo "== lần $try: model khởi đầu $START → run $NAME ($(date +%T))"
  $PY scripts/train_yolo.py --data data6.yaml --model "$START" --imgsz "$IMGSZ" --batch 8 --device cpu \
    --name "$NAME" --epochs "$EPOCHS" --close-mosaic ${CLOSE_MOSAIC:-4} --patience 8 --lr0 ${LR0:-0.004} --cache disk \
    --export "" --threads "$THREADS" --low-priority && { echo "== XONG $NAME ($(date +%T))"; exit 0; }
  echo "== bị dừng (mã $?), thử lại sau 60 giây"
  sleep 60
done
exit 1
