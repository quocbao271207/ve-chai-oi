#!/usr/bin/env bash
# Train bản 2 trên CPU, ~50% máy (6 luồng, ưu tiên thấp), tự chạy lại từ last.pt nếu bị dừng (vd hết RAM).
#   bash ml/scripts/train_local_retry.sh            (chạy từ thư mục gốc dự án)
cd "$(dirname "$0")/.."
export OMP_NUM_THREADS=6 MKL_NUM_THREADS=6 PYTHONUTF8=1 PYTHONIOENCODING=utf-8
PY=.venv/Scripts/python.exe; [ -x "$PY" ] || PY=.venv/bin/python
NAME=vechai6
COMMON="--threads 6 --low-priority"
LAST=runs/vechai/$NAME/weights/last.pt
for try in $(seq 1 30); do
  if [ -f "$LAST" ]; then
    # --resume lỗi nạp checkpoint khi run khởi tạo từ model 10 lớp -> train tiếp bằng cách lấy last.pt làm model khởi đầu
    echo "== lần $try: học tiếp từ $LAST (run mới ${NAME}_cont)"
    cp "$LAST" "runs/vechai/${NAME}_start.pt"
    $PY scripts/train_yolo.py --data data6.yaml --model "runs/vechai/${NAME}_start.pt" --imgsz 416 --batch 4       --device cpu --name ${NAME}_cont --epochs 20 --close-mosaic 5 --patience 10 --lr0 0.005 --export "" $COMMON && exit 0
  else
    echo "== lần $try: train mới"
    $PY scripts/train_yolo.py --data data6.yaml --model runs/vechai/vechai416/weights/best.pt --imgsz 416 --batch 4 \
      --device cpu --name $NAME --epochs 30 --close-mosaic 5 --patience 10 --export "" $COMMON && exit 0
  fi
  echo "== bị dừng (mã $?), thử lại sau 60 giây"
  sleep 60
done
exit 1
