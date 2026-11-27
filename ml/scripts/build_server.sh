#!/usr/bin/env bash
# Dựng dataset trên máy chủ GPU (Linux) giống build_colab.sh, nhưng ép tập val khớp ml/val_manifest.tsv
# để điểm đếm đo ở máy chủ so được với máy cũ và không rò rỉ ảnh val vào train.
#   cd <repo> && bash ml/scripts/build_server.sh
set -euo pipefail
sed -n '1,/^echo "== 7\/7/p' ml/scripts/build_colab.sh | sed '$d' > /tmp/vechai_build_1to6.sh
bash /tmp/vechai_build_1to6.sh
cd ml/scripts
python make_groups.py
python force_split.py
python make_cutouts.py --workers 8
python make_piles.py --train 6000 --val 300
python force_split.py --check
rm -f ../datasets/yolo6/labels/*.cache
echo "== XONG build_server"
