# Ve Chai Ơi! – Dữ liệu & mô hình nhận diện ve chai

Thư mục này phục vụ hai mục tiêu:

1. **Đo độ chính xác đếm** của detector hiện tại (`server/detect.ts`, Claude vision) trên ảnh thật.
2. **Fine-tune YOLO11n chạy trên điện thoại** (ONNX/TFLite) cho 10 lớp của app.

## 🚧 Bản 2 – 6 nhóm giá, đếm cả đống (`vechai6`)

Mục tiêu: **một ảnh, nhiều vật**. Bản 1 đếm thiếu nặng khi đồ chất thành đống.

**Dữ liệu (`ml/datasets/yolo6`):**
- `make_groups.py` gộp 10 lớp thành **6 nhóm giá**: `plastic` (PET + HDPE), `can`, `metal`, `paper` (giấy + carton), `glass`, `ewaste`.
  - Tetra và pin bị bỏ khỏi model (người dùng vẫn chọn tay được).
  - Lọc nhãn bẩn: ảnh bốt điện thoại của Open Images, ảnh có nhãn pin sai, box trùng, box tí hon.
- `make_cutouts.py` tách nền từng vật: dùng polygon có sẵn của TACO, các nguồn còn lại dùng GrabCut.
- `make_piles.py` ghép **3.300 ảnh đống, mỗi ảnh 5–25 vật** che khuất nhau, đặt trên nền sàn nhà hoặc mặt đất thật.
- Xem trước: `ml/preview/dong_ghep.jpg`.

**Mốc của bản 1** (`eval_count.py --old`, val, conf 0.25):

| Tập con | MAE (vật/ảnh) | Đếm đúng ±10% |
|---|---:|---:|
| Ảnh thật ≥5 vật | 5,7 | 26,5% |
| Ảnh đống ghép | 12,1 | 0% |

### Kết quả bản 2 – đang dùng trong app (`public/models/vechai-yolo.onnx`)
Train trên CPU 13 epoch (máy hết RAM ở epoch 14), học tiếp từ bản 1, mAP50 **0,528**, mAP50-95 0,345.

Đếm ở conf 0.15 so với bản 1 (conf 0.25):

| Tập con val | Bản 1: MAE / ±10% | Bản 2: MAE / ±10% | Bản 2: số vật thấy / thật |
|---|---|---|---:|
| Ảnh thật 1–4 vật | 0,4 / 92% | 0,5 / 90% | 1,14 |
| Ảnh thật ≥5 vật | 5,7 / 26,5% | 5,7 / 21% | 0,62 |
| Ảnh đống ghép | 12,1 / 0% | **3,1 / 36%** | 0,96 |

**Hạn chế:** trên 8 ảnh mẫu thật (`public/samples`, đống chai, lon, carton dày đặc), cả bản 1 lẫn bản 2 đều nhận ra rất ít vật. Ảnh ghép giúp đếm ảnh ghép, nhưng chưa chuyển sang được ảnh đống thật. Muốn đếm tốt đống thật thì cần ảnh đống thật có nhãn, theo một trong các cách:
- tự gán nhãn ảnh ở Huế (mục 4);
- gán nhãn tự động bằng model lớn: Claude vision (`server/detect.ts`) hoặc model từ vựng mở như YOLO-World / Grounding DINO, rồi người kiểm lại;
- train ở `imgsz` 640 cho vật nhỏ trong đống.

Lỗi đã biết: `train_yolo.py --resume` không nạp được checkpoint của run khởi tạo từ model 10 lớp. Muốn học tiếp thì train mới với `--model runs/vechai/vechai6/weights/last.pt`.

### Train trên GPU Colab (khuyên dùng: nhanh hơn CPU khoảng 30 lần)
```bash
python ml/scripts/pack_for_colab.py
```
1. Lệnh trên tạo `ml/colab/vechai6_colab.zip` (~1,2 GB), gồm ảnh, nhãn, model khởi đầu và script đánh giá.
2. Tải file zip lên Google Drive, vào thư mục `MyDrive/vechai/`.
3. Mở [`colab/train_colab.ipynb`](colab/train_colab.ipynb) trên Colab (File → Upload notebook), chọn **T4 GPU** rồi chạy từng ô.
   - Notebook train khoảng 60 epoch, đo khả năng đếm và xuất ONNX.
   - Kết quả được lưu thẳng vào Drive. Nếu Colab ngắt giữa chừng thì chạy ô "Train tiếp".
4. Tải `best.pt` về `ml/runs/vechai/vechai6_gpu/weights/`, rồi chạy:
   ```bash
   python ml/scripts/publish_model.py --weights ml/runs/vechai/vechai6_gpu/weights/best.pt --imgsz 416 --conf 0.25 --iou 0.6 --data ml/runs/data.resolved.yaml
   ```

### Train trên CPU (chậm)
```bash
python ml/scripts/train_yolo.py --data data6.yaml --model runs/vechai/vechai416/weights/best.pt --imgsz 416 --batch 8 --device cpu --name vechai6 --time 5 --close-mosaic 3 --export ""
```

## ✅ Bản 1 đã huấn luyện – `vechai-yolo`

- **Dữ liệu**: 10.323 ảnh từ TACO, Drinking Waste, Garbage Object Detection, GIZ e-waste, Open Images. Chi tiết nguồn, license, xử lý và ghi nguồn: **[DATASETS.md](DATASETS.md)**. Dựng lại từ đầu: `bash ml/scripts/build_dataset.sh`.
- **Huấn luyện** (CPU, không cần GPU):
  `python ml/scripts/train_yolo.py --imgsz 416 --time 4.5 --optimizer SGD --close-mosaic 3 --name vechai416 --export onnx`
  ⚠️ Luôn đặt `--optimizer SGD` khi train trên CPU: chế độ `auto` của Ultralytics 8.4 chọn MuSGD cho lần train dài, chậm hơn ~6 lần.
- **Đưa vào app**: `python ml/scripts/publish_model.py --weights ml/runs/vechai/vechai416/weights/best.pt --imgsz 416`
  → `public/models/vechai-yolo.onnx` (~10 MB) + `vechai-yolo.json` (tên lớp, ngưỡng, mAP từng lớp).
- **Trong app**: `src/lib/localDetect.ts` chạy model bằng onnxruntime-web (WASM, ~0,3 s/ảnh trên laptop). Được dùng tự động khi máy chủ chưa có khoá AI hoặc mất mạng — nhãn "AI trên máy" ở màn kết quả.
- **Kết quả** (tập val 1.656 ảnh, 15 epoch / 4,5 giờ CPU Ryzen 5 5500U, ảnh 416px):

  | | mAP50 | | Lớp | AP50 | | Lớp | AP50 |
  |---|---:|---|---|---:|---|---|---:|
  | **Tất cả** | **0,470** | | can | 0,735 | | paper | 0,495 |
  | mAP50-95 | 0,342 | | ewaste | 0,696 | | metal | 0,184 |
  | Precision | 0,731 | | pet | 0,671 | | tetra | 0,016 |
  | Recall | 0,385 | | glass | 0,663 | | battery | 0,000 |
  | | | | hdpe | 0,639 | | carton | 0,595 |

  **Đếm** (`eval_detector.py --no-api`, ngưỡng 0,25 — tốt nhất trong 0,15/0,25/0,35): sai số tuyệt đối trung bình 0,74 vật/ảnh;
  **63,3% ảnh có giá trị ước tính trong ±10%**. Nhưng đống 6–20 vật chỉ đạt 12,5% vì model **đếm thiếu** (recall thấp) → app vẫn yêu cầu người dùng kiểm tra lại số lượng.
  mAP vẫn đang tăng ở epoch cuối (0,33 → 0,47), train thêm sẽ còn lên. metal/tetra/battery cần thêm dữ liệu (xem DATASETS.md).
  Chi tiết: `ml/runs/eval/conf0.25/summary.md`, đường cong train: `ml/runs/vechai/vechai416/results.png`.
- **Train tiếp** (thêm ảnh Huế, hoặc train lâu hơn trên GPU/Colab): thêm ảnh vào `ml/datasets/yolo`, rồi `train_yolo.py --model ml/runs/vechai/vechai416/weights/best.pt ...`.

| id | lớp | mô tả | giá (VND/vật) |
|---|---|---|---|
| 0 | `pet` | chai nhựa PET trong | 132 |
| 1 | `can` | lon nhôm | 420 |
| 2 | `glass` | chai/lọ thuỷ tinh | 525 |
| 3 | `carton` | thùng/hộp carton, bìa cứng | 1 050 |
| 4 | `paper` | giấy báo, giấy văn phòng (1 vật = 1 xấp ~1 kg) | 4 000 |
| 5 | `hdpe` | nhựa cứng đục (can sữa, chai dầu gội, nước giặt) | 420 |
| 6 | `metal` | sắt thép, nồi chảo, kim loại vụn | 4 000 |
| 7 | `ewaste` | điện thoại, sạc, đồ điện tử nhỏ | 8 000 |
| 8 | `tetra` | hộp sữa giấy, Tetra Pak | 0 |
| 9 | `battery` | pin rời (nguy hại) | 0 |

Thứ tự id **phải giữ nguyên**: trùng với `MATERIALS` trong `server/detect.ts`, `class_map.yaml`, `data.yaml`.

---

## 1. So sánh bộ dữ liệu công khai

Tra cứu và đối chiếu tháng 11/2026. **Luôn kiểm tra lại license trên trang gốc trước khi dùng cho sản phẩm thương mại.**
"TM" = có được dùng thương mại không.

| Bộ dữ liệu | Link | License (TM?) | Ảnh | Nhãn | Lớp liên quan → lớp của mình | Ghi chú |
|---|---|---|---|---|---|---|
| **TACO** – Trash Annotations in Context | [tacodataset.org](http://tacodataset.org) · [GitHub](https://github.com/pedropro/TACO) · [Zenodo](https://zenodo.org/records/3587843) | Code/nhãn: MIT; bản Zenodo v1.0: CC BY 4.0 (**TM được**, ghi nguồn) | 1 500 (bản chính thức) + bộ nhãn "unofficial" | Polygon + bbox (COCO), 60 category / 28 supercategory | Clear plastic bottle→pet, Drink can→can, Glass bottle/jar→glass, Corrugated/Other carton/Pizza box→carton, Normal/Magazine paper→paper, Other plastic bottle→hdpe, Scrap metal/Food can/Aerosol→metal, Drink carton→tetra, Battery→battery | Rác vứt ngoài đường (châu Âu), mỗi ảnh thường 1–vài vật → không giống đống ve chai. Nhiều lớp rất ít mẫu. Ảnh tải từ Flickr. Bảng ánh xạ đầy đủ: `class_map.yaml`. |
| **Drinking Waste Classification** | [Kaggle](https://www.kaggle.com/datasets/arkadiyhacks/drinking-waste-classification) · [Dataset Ninja](https://datasetninja.com/drinking-waste) | CC0 1.0 (**TM được**) – theo Dataset Ninja & waste-datasets-review | 4 816 ảnh / 5 058 box (Dataset Ninja) | Bbox, có sẵn file YOLO (`YOLO_imgs`) | AluCan→can, Glass→glass, PET→pet, HDPEM→hdpe | Mỗi ảnh 1 vật, nền đơn giản (đồ án UCL) → tốt để học hình dạng, kém cho đếm đống. Thứ tự id lớp trong file .txt **chưa xác minh** → script suy lớp theo tiền tố tên file. |
| **ZeroWaste** (CVPR 2022) | [ai.bu.edu/zerowaste](https://ai.bu.edu/zerowaste) · [GitHub](https://github.com/dbash/zerowaste) | CC BY-NC 4.0 (**không TM**) | 4 503 có nhãn (+ ảnh không nhãn) | Instance segmentation + bbox | cardboard→carton, metal→metal (soft/rigid plastic: không tách được pet/hdpe) | Ảnh băng chuyền nhà máy phân loại, vật chồng chất, biến dạng → hữu ích để **nghiên cứu/đánh giá** khả năng đếm vật chồng lấn; không dùng để train model thương mại. Một số bản sao Roboflow ghi CC BY 4.0 – không đáng tin, theo bản gốc. |
| **pLitterStreet** (AIT) | [Zenodo 8288500](https://zenodo.org/records/8288500) · [GitHub gicait/pLitter](https://github.com/gicait/pLitter) | CC BY 4.0 (**TM được**) | >13 000 | Bbox (COCO) | Rác nhựa ven đường; danh sách lớp chưa xác minh | **Có ảnh Việt Nam (Cần Thơ)**, Thái Lan, Sri Lanka. Chụp từ camera gắn xe, vật nhỏ, xa → dùng làm ảnh nền/âm tính Đông Nam Á, hoặc pseudo-label; không khớp trực tiếp 10 lớp. File ~13.7 GB. |
| **Roboflow "Plastic recyclable detection"** | [bản gốc](https://universe.roboflow.com/recycle-waste-detections/plastic-recyclable-detection-zf7pe) · [fork CC BY](https://universe.roboflow.com/kodi-mahender/plastic-recyclable-detection-zf7pe-mzzrm) | Fork: CC BY 4.0 (TM được); bản gốc: chưa rõ | chưa xác minh | Bbox | Aluminum Can→can, HDPE Plastic→hdpe, PET Bottle→pet, **UHT-Box→tetra** | Một trong số ít nguồn có hộp sữa giấy (tetra). Roboflow chặn truy cập tự động nên chưa kiểm tra được số ảnh. Export YOLO rồi dùng `drinking_waste_to_yolo.py --mode ids --map-key roboflow_plastic_recyclable`. |
| **TrashNet** | [GitHub](https://github.com/garythung/trashnet) · [HF](https://huggingface.co/datasets/garythung/trashnet) | MIT (**TM được**) | 2 527 | Chỉ phân loại | glass, paper, cardboard, plastic, metal, trash | Mỗi ảnh 1 vật trên nền trắng. Không có bbox → chỉ dùng train/kiểm tra bộ phân loại crop. |
| **Garbage Classification (12 classes)** | [Kaggle](https://www.kaggle.com/datasets/mostafaabla/garbage-classification) | Database: ODbL; nội dung © tác giả gốc (**TM rủi ro** – ảnh cào từ web) | 15 150 | Chỉ phân loại | battery→battery, brown/green/white-glass→glass, cardboard→carton, paper→paper, metal→metal, plastic | Có lớp **battery**. Ảnh web, không phải ảnh đống. |
| **Garbage Dataset V2** (sumn2u) | [Kaggle](https://www.kaggle.com/datasets/sumn2u/garbage-classification-v2) | MIT (theo waste-datasets-review) | 19 762 | Phân loại | battery, metal, glass, paper, cardboard, plastic | Thay thế cho bộ 12 lớp với license rõ hơn. |
| **OpenLitterMap** | [openlittermap.com](https://openlittermap.com) | Dữ liệu: ODbL; code GPL-3.0; license ảnh chưa rõ | >100 000 | Tag đa nhãn (không bbox) | nhiều tag (bottle, can…) | Không có bbox → chỉ để tham khảo/pseudo-label. |
| **WaDaBa** | [wadaba.pcz.pl](http://wadaba.pcz.pl) | Phải ký thoả thuận license, nghiên cứu (**không TM**) | 4 000 | Phân loại theo loại nhựa (PET, PE-HD, PP, PS…) | PET→pet, PE-HD→hdpe | Ảnh 1 vật trong phòng lab; hữu ích để phân biệt PET/HDPE. |
| Roboflow – dự án tên tiếng Việt | ["Rác thải còn lại"](https://universe.roboflow.com/binh-nguyen-5p1vq/rac-thai-con-lai) (877 ảnh, export YOLO) · ["tái chế"](https://universe.roboflow.com/hc-su/tai-che-nfsv4) · [HCMUT Trash Detection](https://universe.roboflow.com/ho-chi-minh-university-of-technology-h5m9h/trash-detection-ro9yr) | Chưa xác minh | – | Bbox | Chưa rõ | Có thể là ảnh Việt Nam nhưng lớp/license chưa kiểm tra được (Roboflow trả 403). Mở trang bằng trình duyệt để xem trước khi dùng. |
| Mendeley "Trash Detection Dataset" (2025) | [data.mendeley.com/datasets/z732f9pwxt](https://data.mendeley.com/datasets/z732f9pwxt) | Chưa xác minh | – | Bbox YOLO | CARDBOARD→carton, GLASS→glass, METAL→metal, PAPER→paper, PLASTIC | Lớp "PLASTIC" gộp → không tách pet/hdpe. |

Tổng hợp tham khảo thêm: [AgaMiko/waste-datasets-review](https://github.com/AgaMiko/waste-datasets-review) (≈50 bộ dữ liệu rác).

### Khoảng trống quan trọng
- **Không có bộ công khai nào chụp "đống ve chai" trong hộ gia đình Việt Nam.** Các lớp `paper` (xấp giấy), `metal` (sắt vụn, nồi chảo), `ewaste`, `battery`, `tetra` gần như không có dữ liệu bbox → **bắt buộc tự thu thập ảnh Huế** (mục 3).
- Ảnh công khai chủ yếu là 1 vật/ảnh hoặc rác rải rác; bài toán của mình là **đếm vật chồng lấn** → bộ test phải là ảnh đống thật.

## 2. Kết hợp đề xuất

| Mục đích | Dữ liệu |
|---|---|
| **Bộ test đếm (đóng băng)** | ~300 ảnh đống ve chai Huế tự gán nhãn. Không bao giờ dùng để train. Phụ: tập val của TACO + Drinking Waste để kiểm tra nhanh. |
| **Train YOLO (thương mại được)** | TACO (MIT/CC BY 4.0) + Drinking Waste (CC0) + Roboflow Plastic recyclable fork CC BY (cho `tetra`) + ảnh Huế (trọng số lớn nhất, nên nhân bản/oversample ×2–3) + vài trăm ảnh nền từ pLitterStreet (CC BY 4.0). |
| **Chỉ nghiên cứu** | ZeroWaste (CC BY-NC) để thử khả năng đếm vật chồng lấn; WaDaBa để kiểm tra PET vs HDPE. |

## 3. Pipeline

Cài môi trường (khuyên dùng venv riêng, ổ D: vì C: đầy):

```powershell
$env:TMP="D:/QBao projects/VeChaiOi/.tmp"; $env:TEMP=$env:TMP
python -m venv ml/.venv; ml/.venv/Scripts/activate
pip install -r ml/requirements.txt
```

1. **Tải TACO** (~2.7 GB ảnh gốc; `--small` để lấy ảnh 640px):
   `python ml/scripts/download_taco.py --out ml/datasets/taco`
2. **Chuyển TACO → YOLO** (lọc lớp theo `class_map.yaml`, bỏ EXIF/GPS, chia train/val 85/15 cố định):
   `python ml/scripts/taco_to_yolo.py --taco ml/datasets/taco --out ml/datasets/yolo`
3. **Drinking Waste**: tải tay từ Kaggle (cần tài khoản), giải nén vào `ml/datasets/raw/drinking_waste/`, rồi
   `python ml/scripts/drinking_waste_to_yolo.py --src ml/datasets/raw/drinking_waste/YOLO_imgs --out ml/datasets/yolo`
   Xem bảng "id gốc → tiền tố file" script in ra để biết thứ tự lớp gốc.
4. **Roboflow (tuỳ chọn)**: export "YOLOv8" → giải nén → đọc thứ tự `names` trong `data.yaml` của export →
   `python ml/scripts/drinking_waste_to_yolo.py --src <export> --mode ids --src-names "Aluminum Can,HDPE Plastic,PET Bottle,UHT-Box" --map-key roboflow_plastic_recyclable --prefix rf_`
5. **Ảnh Huế**: export YOLO từ công cụ gán nhãn, chép vào `ml/datasets/yolo/images|labels/{train,val}` (prefix `hue_`), riêng bộ test để ở `ml/datasets/hue_test/{images,labels}`.
6. **Train**: `python ml/scripts/train_yolo.py` (mặc định YOLO11n, 100 epoch, 640px, early-stop 30, export ONNX + TFLite). Chạy thử: `--epochs 3 --fraction 0.1 --export ""`. TFLite cần `tensorflow`.
7. **Đánh giá** (mục 5): `python ml/scripts/eval_detector.py --images ml/datasets/hue_test/images --yolo-weights ml/runs/vechai/yolo11n/weights/best.pt`

## 4. Thu thập & gán nhãn ảnh Huế

**Công cụ khuyên dùng**
- **Label Studio** (mã nguồn mở, tự host bằng `pip install label-studio`, export YOLO) – đơn giản cho 1–3 người gán nhãn.
- **CVAT** (mã nguồn mở, Docker; có cvat.ai bản cloud) – mạnh hơn cho nhóm, có review/QA, hỗ trợ SAM để vẽ box nhanh.
- **Roboflow** – nhanh và có auto-label, nhưng **gói miễn phí công khai dữ liệu** → chỉ dùng nếu chấp nhận public hoặc trả phí.

**Cách chụp**
- Điện thoại phổ thông (Android tầm trung là chính), chụp như người dùng thật: từ trên xuống hoặc chéo 45°, cả đống lọt khung.
- Đa dạng: sân xi măng, nền gạch, hiên nhà, trong bao tải/thúng; sáng/tối/đèn vàng; đống 1–5, 6–20, >20 vật.
- Không chụp mặt người, biển số nhà; script convert đã xoá EXIF/GPS. Xin phép chủ nhà/vựa ve chai.
- Mục tiêu: **≥1 500 ảnh train/val + 300 ảnh test**; **≥500 box mỗi lớp** (ewaste/battery ≥200). Theo dõi số box mỗi lớp sau mỗi đợt.

**Quy tắc gán nhãn (1 box = 1 vật được tính tiền)**

| Lớp | Quy tắc |
|---|---|
| `pet` | Mỗi chai PET trong = 1 box, kể cả bị bóp bẹp, còn/không nắp. Chai PET màu (xanh lá Sprite) vẫn là `pet`. |
| `can` | Mỗi lon nhôm = 1 box, kể cả bẹp. Lon sắt đồ hộp (cá, sữa đặc) → `metal`. |
| `glass` | Mỗi chai/lọ nguyên = 1 box. Mảnh vỡ, ly, kính tấm: không gán. |
| `carton` | Mỗi thùng/hộp, hoặc mỗi tấm carton đã gấp phẳng nhìn tách được = 1 box. Chồng carton buộc dây không đếm được từng tấm → 1 box cho cả bó và ghi chú `bundle` (để xét riêng khi đánh giá). |
| `paper` | **1 box = 1 xấp ~1 kg** (khớp với prompt của API và giá 4 000đ). Xấp nhỏ hơn ~0,5 kg gộp với xấp bên cạnh; tờ lẻ rải rác không gán. |
| `hdpe` | Can/chai nhựa đục cứng (can dầu, chai sữa, dầu gội, nước giặt), xô chậu nhựa = 1 box mỗi cái. |
| `metal` | Mỗi món sắt/thép (nồi, chảo, thanh sắt, lon đồ hộp) = 1 box. Đống vụn nhỏ → 1 box cho mỗi cụm ~1 kg. |
| `ewaste` | Mỗi thiết bị = 1 box (điện thoại, cục sạc, quạt nhỏ, bàn phím). Dây cáp rời không gán. |
| `tetra` | Mỗi hộp sữa giấy/nước trái cây = 1 box, kể cả đã ép dẹt. |
| `battery` | Mỗi viên pin = 1 box (AA/AAA, pin cúc, pin sạc). Pin trong thiết bị: chỉ gán `ewaste`. |

Chung: box ôm sát phần **nhìn thấy**; vật bị che >70% hoặc không xác định được loại thì **bỏ qua**; vật cắt ở mép ảnh vẫn gán nếu nhận ra. Mỗi ảnh có người thứ hai rà lại (ít nhất 10% ảnh gán nhãn chéo để đo độ lệch giữa người gán).

## 5. Giao thức đánh giá độ chính xác đếm

- **Bộ test**: ~300 ảnh đống Huế, gán nhãn theo mục 4, **đóng băng** (không train, không chỉnh prompt dựa trên từng ảnh test). Ground truth = số box mỗi lớp.
- **Chạy**: API đang chạy (`npm run dev:api`, cổng 8787) →
  `python ml/scripts/eval_detector.py --images ml/datasets/hue_test/images [--yolo-weights best.pt]`
  Kết quả: `ml/runs/eval/<thời gian>/per_image.csv` + `summary.md`.
- **Chỉ số**
  - **MAE theo lớp** = trung bình |dự đoán − thật| số vật mỗi lớp mỗi ảnh; kèm **bias** (dương = đếm thừa).
  - **Tổng số vật**: MAE và MAPE.
  - **Giá trị đống** = Σ số vật × giá (bảng trên). Sai số % = (dự đoán − thật)/thật. Báo cáo MAE (VND), MAPE và **% đống có sai số giá trị trong ±10%** (chỉ số chính cho sản phẩm). Đống có giá trị thật = 0 (chỉ tetra/pin) tính là đạt nếu dự đoán cũng = 0.
  - Chia nhóm theo kích thước đống: 1–5, 6–20, >20 vật.
- **Lưu ý**: Claude có tính ngẫu nhiên → chạy API 2–3 lần, báo cáo trung bình và độ dao động. Ghi lại phiên bản model/prompt trong `summary.md` khi so sánh. Mục tiêu gợi ý cho MVP: ≥70% đống trong ±10% giá trị, bias tổng số vật trong ±5%.
- YOLO: ngoài chỉ số đếm, xem thêm mAP50 từ `train_yolo.py`; chỉnh `--conf` (0.2–0.4) trên tập val (không phải test) để đếm sát nhất.
