# Dữ liệu huấn luyện model `vechai-yolo` (bản 1)

Model YOLO11n chạy trên điện thoại được huấn luyện từ **5 bộ dữ liệu công khai**, tất cả đều cho phép dùng thương mại kèm ghi nguồn.
Tổng **10.323 ảnh** (train 8.667 / val 1.656), chia train/val cố định theo hash tên file (`scripts/common.py: split_of`).

| Tiền tố | Nguồn | License | Ảnh dùng | Lớp lấy được (→ lớp của app) | Ghi chú xử lý |
|---|---|---|---|---|---|
| `taco_` | [TACO](https://github.com/pedropro/TACO) – Proença & Simões 2020, bản chính thức + bộ nhãn cộng đồng | Nhãn MIT/CC BY 4.0; ảnh Flickr | 2.688 | pet, can, glass, carton, paper, hdpe, metal, tetra, battery | `download_taco.py --unofficial --small` → `taco_to_yolo.py` (ánh xạ 60 category trong `class_map.yaml`, giữ 10% ảnh không nhãn làm nền) |
| `dw_` | [Drinking Waste Classification](https://www.kaggle.com/datasets/arkadiyhacks/drinking-waste-classification) – Arkadiy Serezhkin | CC0 | 2.400 | can, glass, pet, hdpe | Mỗi ảnh 1 vật. Giới hạn 600 ảnh/lớp để không lấn át. Đã xác minh thứ tự id gốc: 0 AluCan, 1 Glass, 2 HDPEM, 3 PET |
| `gb_` | [Garbage Object Detection](https://huggingface.co/datasets/keremberke/garbage-object-detection) (Roboflow "garbage-classification-3") | CC BY 4.0 | 3.500 | carton, glass, paper | Loại ảnh có nhãn `metal`/`plastic` (gộp nhiều loại của app); `biodegradable` coi là nền. Bỏ 1.708 box lồng trong box cùng lớp (nắp thùng carton gán riêng → đếm thừa) bằng `dedupe_nested.py` |
| `giz_` | [GIZ e-waste dataset (YOLO labels)](https://huggingface.co/datasets/GIZ/e-waste-dataset-yolo-labels) – GIZ Data Lab | CC BY 4.0 | 578 | ewaste, metal | Ảnh thật ở bãi phế liệu. Máy tính, laptop, TV, lò vi sóng, tủ lạnh, máy lạnh → `ewaste`; máy nén (lốc) → `metal` (bán theo ký sắt/đồng). Xoay ảnh theo EXIF cho khớp nhãn Label Studio |
| `oi_` | [Open Images V7](https://storage.googleapis.com/openimages/web/index.html) – Google (bộ validation + test) | Box CC BY 4.0, ảnh CC BY 2.0 | 1.157 | ewaste, metal | Điện thoại, bàn phím, chuột, điều khiển, máy tính bỏ túi, tai nghe, quạt máy, máy tính bảng, điện thoại bàn → `ewaste`; chảo, chảo sâu lòng, nồi áp suất → `metal`. **Không** dùng `Tin can` vì lẫn lon nhôm. Bỏ box nhóm (IsGroupOf) và tranh vẽ |

Sau khi gộp: `sanitize_labels.py` kẹp box vào khung ảnh và bỏ box hỏng.

## Số box theo lớp (train / val)

| Lớp | Train | Val | Nhận xét |
|---|---:|---:|---|
| pet | 1.240 | 263 | |
| can | 1.055 | 177 | |
| glass | 3.639 | 823 | |
| carton | 2.311 | 356 | |
| paper | 3.004 | 427 | Nhãn công khai là **từng tờ/vật**, app quy ước 1 box = 1 xấp ~1kg → cần ảnh Huế để dạy lại |
| hdpe | 910 | 171 | |
| metal | 425 | 108 | Ít |
| ewaste | 2.292 | 471 | Chủ yếu đồ lớn (GIZ) và điện thoại/bàn phím (Open Images) |
| tetra | 88 | 15 | **Rất ít** – model gần như chưa học được |
| battery | 23 | 1 | **Rất ít** – model gần như chưa học được |

## Khoảng trống cần ảnh Huế tự thu thập
- **Đống ve chai trong nhà** (nhiều vật chồng lên nhau): không bộ nào có.
- **Hộp sữa giấy, pin**: cần ≥300 box mỗi loại. Có thể bổ sung từ Roboflow Universe (cần tài khoản/API key miễn phí, kiểm tra license từng bộ).
- **Giấy theo xấp**, **sắt vụn kiểu Việt Nam** (thanh sắt, khung xe đạp, nồi nhôm).

Hướng dẫn chụp và gán nhãn: [README.md mục 4](README.md#4-thu-thập--gán-nhãn-ảnh-huế).

## Ghi nguồn (bắt buộc với CC BY)
- TACO: Pedro F. Proença, Pedro Simões. *TACO: Trash Annotations in Context for Litter Detection*. arXiv:2003.06975, 2020.
- Garbage Object Detection: Roboflow Universe "Material Identification – garbage-classification-3", qua keremberke trên Hugging Face, CC BY 4.0.
- GIZ Data Lab, *e-waste dataset with YOLO labels*, Hugging Face, CC BY 4.0.
- Open Images V7: Kuznetsova et al., *The Open Images Dataset V4*, IJCV 2020. Box CC BY 4.0, ảnh CC BY 2.0 theo từng tác giả Flickr.
- Drinking Waste Classification: Arkadiy Serezhkin, Kaggle, CC0.
