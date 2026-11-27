#!/usr/bin/env bash
# Sau MỖI epoch của train_count_cpu.sh: xuất last.pt → ONNX, chạy val, chấm bằng hậu xử lý của app.
# In một dòng / epoch:  e<N> {"real_1-4":..,"real_5+":..,"pile":..,"ALL":..}
#   bash ml/scripts/watch_epochs.sh [run_name]
cd "$(dirname "$0")"
RUN=${1:-vechai6_count}
PY=../.venv/Scripts/python.exe
export OMP_NUM_THREADS=3 PYTHONUTF8=1
CSV=../runs/vechai/$RUN/results.csv
mkdir -p ../runs/countlab/ckpt
done_n=$(($(wc -l < "$CSV" 2>/dev/null || echo 1) - 1))
while true; do
  n=$(($(wc -l < "$CSV" 2>/dev/null || echo 1) - 1))
  if [ "$n" -gt "$done_n" ]; then
    done_n=$n
    cp "../runs/vechai/$RUN/weights/last.pt" "../runs/countlab/ckpt/${RUN}_e$n.pt"
    $PY -c "from ultralytics import YOLO; YOLO('../runs/countlab/ckpt/${RUN}_e$n.pt').export(format='onnx', imgsz=${IMGSZ:-416}, opset=12, simplify=True, dynamic=False)" > /dev/null 2>&1
    $PY count_lab.py dump --weights "../runs/countlab/ckpt/${RUN}_e$n.onnx" --mode full --imgsz ${IMGSZ:-416} --tag "${RUN}_e${n}" > /dev/null 2>&1
    map=$(tail -1 "$CSV" | cut -d, -f8)
    echo "e$n mAP50=$map $($PY count_lab.py appeval ../runs/countlab/${RUN}_e${n}.json | cut -d' ' -f2-)"
  fi
  if grep -qa "== XONG" ../${TRAIN_LOG:-../runs/train_count.log} 2>/dev/null; then echo "TRAINING DONE"; exit 0; fi
  sleep 120
done
