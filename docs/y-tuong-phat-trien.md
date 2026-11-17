# Ve Chai Ơi! – Ý tưởng phát triển (nghiên cứu 11/2026)

> Mục tiêu: các hướng **sáng tạo, không hiển nhiên** để phát triển dự án, bám vào bối cảnh Huế và vào code hiện có.
> Đã loại trừ những gì app **đã có** (xem `README.md`, `ml/README.md`): chụp & định giá, đăng/tự mang tới vựa, túi tích luỹ 5 kg, Hạt xanh, cây 7 cấp, mốc quà, huy hiệu, chuỗi tuần, thử thách tuần, xếp hạng khu/Trường học xanh, bản đồ điểm nóng, lộ trình orienteering, chế độ Tổ, đọc to bằng giọng nói, bảng EPR, YOLO11n trên máy, chống ảnh trùng.
>
> Ký hiệu công sức (cho một đội hackathon 3–5 người, vài ngày): **S** ≤ 1 ngày · **M** 2–3 ngày · **L** > 3 ngày hoặc cần đối tác thật.
> AI: **CV** = Claude vision · **CT** = Claude văn bản · **YOLO** = model trên máy.

---

## 1. Bối cảnh Huế đáng khai thác

| Sự thật | Hàm ý cho sản phẩm | Nguồn |
|---|---|---|
| Dự án TVA (WWF‑VN, WWF‑Na Uy tài trợ) đã có **3 tổ hợp tác ve chai công nghệ** (tổ số 3 ra mắt 18/7/2025), dùng app **mGreen**; ~2.000 hộ, 3.000 giao dịch; >100 tấn từ 2023 | Đừng cạnh tranh trực diện với mGreen. Định vị **lớp bổ sung** (AI định giá, DIY, du lịch, EPR) hoặc **tích hợp**/bán cho tổ | [Báo Văn Hoá](https://baovanhoa.vn/chuyen-de/to-ve-chai-cong-nghe-mo-rong-mang-luoi-thu-gom-rac-tai-che-tai-hue-153617.html), [NNMT](https://nongnghiepmoitruong.vn/tp-hue-co-them-to-hop-tac-nghe-ve-chai-cong-nghe-d763377.html), [Happy Vietnam](https://happyvietnam.vnanet.vn/en/hue-turns-waste-into-resource-through-tech-enabled-scrap-collectors/47933.html) |
| Thành viên tổ phần lớn là **phụ nữ trung niên**, ban đầu khó dùng smartphone, phải có đoàn viên trẻ kèm | Thiết kế cho “cô chú”: giọng nói hai chiều, ít chữ, “người kèm cặp” | [Báo Văn Hoá](https://baovanhoa.vn/chuyen-de/to-hop-tac-nghe-ve-chai-lan-toa-loi-song-xanh-154412.html), [Nhân Dân](https://nhandan.vn/ocop/dung-cong-nghe-thu-gom-ve-chai-post895891.html) |
| TVA: giảm gần 1.000 tấn rác nhựa sau 5 năm; thí điểm **Đặt cọc – Hoàn trả** (7/2025–1/2026) ở ĐH Khoa học Huế | Có sẵn đối tác & mô hình hành vi để cắm vào | [VnEconomy](https://vneconomy.vn/hue-giam-gan-1000-tan-rac-thai-nhua-sau-5-nam-trien-khai-du-an-tva.htm), [Báo Văn Hoá](https://baovanhoa.vn/doi-song/thi-diem-mo-hinh-dat-coc-hoan-tra-huong-den-giam-thai-nhua-168126.html) |
| “Trường học giảm nhựa” từ 2022: **180 trường, >54.000 học sinh**; Huế là điểm kết nối mạng lưới Trường học sinh thái ASEAN miền Trung; thùng rác phân loại ở trường “chưa hiệu quả” | Kênh trường học rất mạnh, và có “nỗi đau” rõ để giải | [NNMT](https://nongnghiepmoitruong.vn/hue-se-la-diem-ket-noi-mang-luoi-truong-hoc-sinh-thai-khu-vuc-mien-trung-d779810.html), [NNMT](https://nongnghiepmoitruong.vn/thung-rac-phan-loai-trong-truong-hoc--vi-sao-chua-hieu-qua-d772179.html) |
| Huế đón **~6,3 triệu lượt khách năm 2025** (1,9 triệu quốc tế); mô hình “Điểm du lịch giảm nhựa” ở Thuỷ Biều, cầu ngói Thanh Toàn; 10–12 tấn rác nhựa & nilon/ngày | Khách du lịch là nhóm người dùng mới, có tiền, thích trải nghiệm | [SGGP](https://www.sggp.org.vn/hue-don-khoang-63-trieu-luot-khach-trong-nam-2025-post829612.html), [Báo Lào Cai](https://baolaocai.vn/xay-dung-diem-den-du-lich-khong-rac-thai-nhua-tai-thua-thien-hue-post388030.html), [Tạp chí Công Thương](https://tapchicongthuong.vn/dich-vu-muon-va-tra-tui-mua-sam-cho-khach-du-lich-nham-giam-rac-thai-nhua-mot-lan-tai-thanh-pho-hue-113069.htm), [Viet Nam News](https://vietnamnews.vn/life-style/1731818/hue-accelerates-shift-toward-green-low-plastic-tourism-models.html) |
| Làng **hoa giấy Thanh Tiên** (làng nghề 2013, điểm du lịch 2019), lớp làm hoa ~30–50k/người; học sinh Phú Lộc làm **nón lá & tranh làng Sình** từ thân chuối, vỏ hàu | DIY có thể mang “hồn Huế”, không chỉ là chai nhựa cắt đôi | [Nhân Dân](https://nhandan.vn/ve-thanh-tien-tham-lang-hoa-giay-post969492.html), [mia.vn](https://mia.vn/cam-nang-du-lich/lang-hoa-giay-thanh-tien-19776), [NNMT](https://nongnghiepmoitruong.vn/che-tac-non-la-va-tranh-tu-phe-pham-nong-ngu-nghiep-d753905.html) |
| Lũ lịch sử cuối 10–đầu 11/2025: thiệt hại >3.270 tỷ; “Ngày Chủ nhật xanh” 9/11, >4.200 đoàn viên dọn rác | Mùa lũ lặp lại hằng năm → “chế độ sau lũ” rất đúng lúc (tháng 11) | [VnEconomy](https://vneconomy.vn/hue-thiet-hai-hon-3270-ty-dong-sau-dot-mua-lu-lich-su.htm), [Tuổi Trẻ](https://tuoitre.vn/huong-ung-loi-keu-goi-cua-chu-tich-tp-hue-nguoi-dan-ra-duong-don-rac-sau-mua-lu-20251109140008173.htm), [NNMT](https://nongnghiepmoitruong.vn/doan-vien-thanh-nien-tp-hue-chung-tay-don-dep-rac-thai-sau-mua-lu-d782210.html) |
| Huế dùng **camera AI + Hue‑S** để phát hiện xả rác; ~1.500 camera theo quy hoạch | Có nền tảng thành phố để kết nối dữ liệu/báo cáo | [VnEconomy](https://vneconomy.vn/ai-giam-sat-rac-thai-hue-chuyen-tu-xu-ly-bi-dong-sang-quan-ly-chu-dong.htm), [PLO](https://plo.vn/hue-tri-nan-xa-rac-bang-camera-phat-nguoi-post536908.html) |
| **NĐ 05/2025** sửa NĐ 08/2022 (tỷ lệ & quy cách tái chế bắt buộc); **TT 07/2025** có định mức chi phí tái chế Fs theo loại bao bì. *Lưu ý*: một nguồn nói **NĐ 110/2026** đã kế thừa/sửa tiếp – cần đối chiếu văn bản gốc | Doanh nghiệp bao bì cần **dữ liệu thu gom có xác minh** → nguồn tiền thật | [KPMG](https://kpmg.com/vn/vi/insights/2025/02/key-amendments-to-vietnam-environment-protection-regulations.html), [VnEconomy](https://vneconomy.vn/quy-dinh-moi-ve-ty-le-tai-che-quy-cach-tai-che-bat-buoc-voi-nha-san-xuat-nhap-khau.htm), [GV Lawyers](https://gvlawyers.com.vn/cap-nhat-phap-luat-thang-3-nam-2025), [LSVN](https://lsvn.vn/phap-luat-ve-trach-nhiem-mo-rong-cua-nha-san-xuat-nha-nhap-khau-kinh-nghiem-cua-mot-so-quoc-gia-tren-the-gioi-va-goi-mo-cho-viet-nam-a178057.html) |
| Nghiên cứu phân loại tại nguồn ở Huế 2022–2025: **rác nguy hại hộ gia đình là nhóm khó phân loại đúng nhất** | Hướng dẫn rác nguy hại có giá trị thực | [Tạp chí Môi trường](https://vjol.info.vn/vea/article/download/133890/110034) |

---

## 2. Bảng tổng hợp 17 ý tưởng

| # | Tên | Góc | AI | Công sức | Wow | Top 5 |
|---|---|---|---|:-:|:-:|:-:|
| 1 | **Xưởng Tái Sinh** – DIY theo vật liệu vừa chụp | Upcycling | CV + CT (+YOLO offline) | M | ★★★★★ | **#1** |
| 2 | **Hoa giấy Thanh Tiên tái sinh** – gói DIY di sản | Di sản/du lịch | CT | S (nội dung) | ★★★★ | (gộp vào #1) |
| 3 | **Hộ chiếu Di sản Xanh** cho du khách | Du lịch | CV/YOLO | M | ★★★★ | **#3** |
| 4 | **Săn nhãn hàng EPR** – nhận diện thương hiệu bao bì | EPR/tiền | CV | S–M | ★★★★★ | **#2** |
| 5 | **Lá chắn an toàn** cho người thu gom | Sinh kế/an toàn | CV + giọng nói | S | ★★★★ | **#4** |
| 6 | **Gán nhãn kiếm Hạt** – vòng lặp dữ liệu Huế | Data/AI | YOLO + CV | M | ★★★★ | **#5** |
| 7 | **Chế độ Sau lũ** | Sự kiện/khẩn cấp | CV | S–M | ★★★★ | dự bị |
| 8 | **Lớp học Ve chai** – bảng giáo viên, đặt cọc trong trường | Giáo dục | CT | M | ★★★ | |
| 9 | **Chợ Tái Sinh** – “còn dùng được thì đừng bán ký” | Chợ tuần hoàn | CV | M–L | ★★★ | |
| 10 | **Sự kiện Xanh** – Festival Huế, Tết, Plogging | Sự kiện | – | S–M | ★★★ | |
| 11 | **Góc Hữu cơ** – compost/bokashi + nối với vườn | Rác hữu cơ | CV + CT | M | ★★★ | |
| 12 | **Rác nguy hại: Hỏi‑Đáp & Ngày thu hồi** | Nguy hại | CV + CT | S–M | ★★★ | |
| 13 | **Ve chai Ơi qua Zalo** – không cần cài app | Tiếp cận | CV | M (demo) / L (thật) | ★★★★ | |
| 14 | **Cô chú nói, app làm** – lệnh giọng nói | Người lớn tuổi | CT | S–M | ★★★ | |
| 15 | **Chỉ số giá ve chai Huế** (crowdsourced) | Data/thị trường | – | S | ★★ | |
| 16 | **Quỹ Tấm lòng** – Hạt thành bảo hiểm/áo mưa cho cô chú | Xã hội/sinh kế | – | S | ★★★ | |
| 17 | **Điểm đen → Hue‑S** + “Wrapped” năm xanh | Cộng đồng/thành phố | CV | S | ★★★ | |

---

## 3. Chi tiết từng ý tưởng

### 1. Xưởng Tái Sinh (DIY từ vật liệu vừa chụp) – ⭐ Top 1
- **Pitch:** Chụp đống ve chai → app gợi ý “làm gì đẹp/hữu ích từ chính những món này”, có bước, độ khó, cảnh báo an toàn; làm xong khoe ảnh, nhận Hạt.
- **Vì sao hợp Huế/VN:** DIY tái chế đã quen ở trường VN (cuộc thi “Tái tạo xanh” – [Tuổi Trẻ](https://tuoitre.vn/cuoc-thi-tai-tao-xanh-ngam-cac-tac-pham-nghe-thuat-tu-vat-lieu-tai-che-20240522233913901.htm); lồng đèn Trung thu từ lon sữa – [Điện máy XANH](https://www.dienmayxanh.com/kinh-nghiem-hay/ho-bien-lon-sua-co-ngay-long-den-561035); chậu cây từ chai nhựa – [Hello Bacsi](https://hellobacsi.com/song-khoe/song-xanh/tai-che-chai-nhua)). Ở Huế, Hội Yêu rác Huế tái chế rác nhựa thành đồ dùng để bán ([SGGP](https://www.sggp.org.vn/nguoi-tre-tu-te-voi-moi-truong-post802707.html)); đã có thư viện tiểu học xây bằng gạch sinh thái ở Huế ([Eco‑Business](https://www.eco-business.com/news/vietnam-looks-for-solutions-to-plastic-pollution-where-government-fails/)).
- **Insight quan trọng:** **Hướng DIY vào những thứ vựa không mua** (`tetra` = 0đ, túi nilon, lọ thuỷ tinh lẻ, carton ướt) để **không lấy mất thu nhập của cô chú ve chai**. Lon nhôm, giấy, sắt (có giá) thì app vẫn khuyên bán/tặng.
- **Cắm vào code:** xem mục 5 (user flow chi tiết).
- **Công sức:** M (thư viện 15–20 hướng dẫn tuyển chọn + endpoint Claude cá nhân hoá + màn hình).
- **Rủi ro:** hướng dẫn AI sai/không an toàn (cắt lon, cắt thuỷ tinh, đun chảy nhựa); “cày Hạt” bằng ảnh DIY giả; nội dung bản quyền; DIY có thể chỉ là “trì hoãn rác” nếu sản phẩm vô dụng → ưu tiên đồ **thật sự dùng được** (chậu tưới nhỏ giọt, hộp đựng, đèn lồng, ecobrick).

### 2. Hoa giấy Thanh Tiên tái sinh – gói DIY di sản (gộp vào #1 khi demo)
- **Pitch:** Bộ hướng dẫn “mang hồn Huế” từ phế liệu: hoa giấy kiểu Thanh Tiên từ giấy báo/hộp sữa, tranh làng Sình in trên giấy tái chế, đèn lồng Trung thu từ lon, mô hình cầu ngói Thanh Toàn từ que kem + carton.
- **Vì sao hợp:** Thanh Tiên là làng nghề có lớp trải nghiệm cho khách ([Nhân Dân](https://nhandan.vn/ve-thanh-tien-tham-lang-hoa-giay-post969492.html)); học sinh Huế đã làm nón lá & tranh làng Sình từ phế phẩm ([NNMT](https://nongnghiepmoitruong.vn/che-tac-non-la-va-tranh-tu-phe-pham-nong-ngu-nghiep-d753905.html)); hoa giấy gắn với Tết.
- **Cắm vào code:** chỉ là thêm nội dung (`src/lib/diyGuides.ts`) + nhãn “Di sản Huế”; mốc quà “workshop” trong `MILESTONES` đổi thành **vé lớp làm hoa ở Thanh Tiên**.
- **Công sức:** S nếu đã có #1. **Rủi ro:** phải xin phép/ghi công nghệ nhân, tránh “chiếm dụng” mẫu truyền thống; nên đồng thiết kế với nghệ nhân và chia doanh thu.

### 3. Hộ chiếu Di sản Xanh (cho du khách) – ⭐ Top 3
- **Pitch:** Du khách nhận “hộ chiếu” số, bỏ chai/lon đúng chỗ tại các **Trạm Xanh** gần Đại Nội, Thiên Mụ, Thuỷ Biều, cầu ngói Thanh Toàn → mỗi trạm đóng **con dấu triện kiểu cung đình**; đủ 5 dấu đổi ly cà phê muối, vé thuyền sông Hương hoặc bông hoa giấy Thanh Tiên.
- **Vì sao hợp:** 6,3 triệu khách/năm; Huế đang đẩy du lịch xanh, giảm nhựa ([Viet Nam News](https://vietnamnews.vn/life-style/1731818/hue-accelerates-shift-toward-green-low-plastic-tourism-models.html), [VnEconomy](https://vneconomy.vn/hue-kien-tao-hanh-trinh-du-lich-moi-mang-sac-xanh.htm)); đã có mô hình “điểm du lịch giảm nhựa” để làm trạm ([Báo Lào Cai](https://baolaocai.vn/xay-dung-diem-den-du-lich-khong-rac-thai-nhua-tai-thua-thien-hue-post388030.html)).
- **Cắm vào code:** dùng lại `Buyer` (thêm `kind: "station"`), lớp vựa trên `VcMap`, check‑in QR ở `BuyerDetail`, `Celebration`; thêm vai trò “Du khách” trong `Onboarding` (app đã song ngữ). Nhận diện bằng **YOLO trên máy** (khách không cần mạng/khóa API; lớp `can`, `pet`, `glass` có AP50 cao nhất).
- **Công sức:** M. **Rủi ro:** trạm phải có người/đối tác vận hành thật; khách không muốn cài app → cần PWA mở bằng QR là chạy; quà phải do doanh nghiệp du lịch tài trợ.

### 4. Săn nhãn hàng EPR (nhận diện thương hiệu bao bì) – ⭐ Top 2
- **Pitch:** Claude vision đọc **logo/nhãn hàng** trên từng chai, lon, hộp sữa → bảng Đối tác hiển thị “Hôm nay Huế thu hồi được 1.240 hộp sữa của bạn”, và nhãn hàng tài trợ **thử thách ×3 Hạt** cho bao bì của họ.
- **Vì sao hợp:** NĐ 05/2025 + TT 07/2025 buộc nhà sản xuất/nhập khẩu đạt tỷ lệ tái chế hoặc đóng góp tài chính ([KPMG](https://kpmg.com/vn/vi/insights/2025/02/key-amendments-to-vietnam-environment-protection-regulations.html), [GV Lawyers](https://gvlawyers.com.vn/cap-nhat-phap-luat-thang-3-nam-2025)); họ cần dữ liệu truy xuất. Hộp sữa giấy (`tetra`) vựa trả 0đ → chính là chỗ nhãn hàng phải “trả tiền” để được thu hồi.
- **Cắm vào code:** mở rộng structured output ở `server/detect.ts` thêm trường `brand?: string` cho mỗi box; `Partner.tsx` thêm biểu đồ theo nhãn hàng; `currentChallenge()` trong `gamification.ts` cho phép thử thách có nhà tài trợ. Dùng **CV** (YOLO không đọc được logo).
- **Công sức:** S–M. **Rủi ro:** độ chính xác logo trên đồ bẹp/bẩn; dùng tên/logo thương hiệu thật trong demo → ghi rõ “minh hoạ”, không ngụ ý hợp tác; quy định EPR đang thay đổi (NĐ 110/2026?) → kiểm tra trước khi pitch.

### 5. Lá chắn an toàn cho người thu gom – ⭐ Top 4
- **Pitch:** Khi người dân chụp, AI gắn cờ **kính vỡ, kim tiêm, bình gas, pin phồng, hoá chất** → ghim trên bản đồ có icon cảnh báo, giọng đọc nhắc “Đơn này có kính vỡ, cô nhớ mang găng”. Kèm **nút SOS** gửi vị trí cho tổ trưởng, và cảnh báo nắng nóng/mưa lũ theo giờ.
- **Vì sao hợp:** khảo sát 246 người nhặt rác ở TP.HCM: bệnh da, phổi, đau lưng, sốt xuất huyết phổ biến ([VietnamNet](https://vietnamnet.vn/en/waste-removal-workers-face-multiple-serious-health-risks-E15494.html)); thương tích do vật sắc, tai nạn giao thông khi kéo xe ban đêm ([Pacific Environment](https://www.pacificenvironment.org/celebrating-waste-pickers-on-world-day-for-safety-and-health-at-work/), [IAWP](https://globalrec.org/document/mapping-of-waste-pickers-in-vietnam/)). WWF/Hội Phụ nữ Huế đã phát găng tay, giày bảo hộ ([Nhân Dân](https://nhandan.vn/ocop/dung-cong-nghe-thu-gom-ve-chai-post895891.html)) → app làm phần “thông tin”.
- **Cắm vào code:** thêm `hazards: string[]` vào kết quả `detect.ts` và `Post`; `CollectorMap`/`Trip` hiện icon; `src/lib/voice.ts` đọc cảnh báo; `Team.tsx` nhận SOS. Dùng **CV** (một prompt phụ); YOLO đã có lớp `battery` nhưng AP = 0.
- **Công sức:** S. **Rủi ro:** báo sai làm người dùng khó chịu (“nhà tôi không có kim tiêm”) → chỉ hiện cho người thu gom; SOS không thay được 113/115.

### 6. Gán nhãn kiếm Hạt – vòng lặp dữ liệu Huế – ⭐ Top 5
- **Pitch:** Mỗi lần người dùng **kéo sửa khung/số lượng** AI đếm sai, ảnh (đã xoá EXIF, có đồng ý) thành dữ liệu huấn luyện; người góp ảnh tốt được Hạt và huy hiệu “Thầy dạy AI”. Bảng “AI Huế đã học được bao nhiêu” công khai.
- **Vì sao hợp:** `ml/README.md` ghi rõ: **không có bộ dữ liệu công khai nào chụp đống ve chai hộ gia đình VN**, model đếm thiếu ở đống 6–20 vật (12,5%), `metal/tetra/battery` thiếu dữ liệu. Mục tiêu ≥1.500 ảnh Huế.
- **Cắm vào code:** `Result.tsx` đã cho sửa số lượng → thêm chế độ sửa khung; lưu cặp (ảnh, nhãn) theo định dạng YOLO giống `ml/scripts/*`; so khớp **YOLO vs CV** – chỗ hai bên bất đồng là ảnh đáng gán nhãn nhất (active learning); `imagehash.ts` chống trùng.
- **Công sức:** M. **Rủi ro:** quyền riêng tư (ảnh trong nhà) → opt‑in rõ ràng, làm mờ mặt/biển số; nhãn bẩn → cần người duyệt, hoặc chỉ nhận khi hai người gán khớp nhau.

### 7. Chế độ Sau lũ (dự bị cho top 5)
- **Pitch:** Khi thành phố bật “Sau lũ”, app chuyển sang: phân loại **đồ ngập** (giấy/carton ướt mất giá, điện tử ngập = nguy hại, đồ gỗ/nệm cồng kềnh), bản đồ điểm tập kết, đăng ký “Chủ nhật xanh”, và cho cô chú ve chai ưu tiên lấy kim loại/nhựa còn giá trị trước khi xe rác chở đi.
- **Vì sao hợp:** lũ lịch sử 2025, thành phố kêu gọi dân dọn rác, >4.200 đoàn viên ra quân ([Tuổi Trẻ](https://tuoitre.vn/huong-ung-loi-keu-goi-cua-chu-tich-tp-hue-nguoi-dan-ra-duong-don-rac-sau-mua-lu-20251109140008173.htm), [NNMT](https://nongnghiepmoitruong.vn/doan-vien-thanh-nien-tp-hue-chung-tay-don-dep-rac-thai-sau-mua-lu-d782210.html)); tháng 11 là mùa lũ.
- **Cắm vào code:** cờ `disasterMode` trong `region.ts`; bảng giá thay thế trong `materials.ts` (`unitPrice` đã nhận `priceBoard`); thử thách tuần đặc biệt; `RoutePlanner` thêm điểm tập kết làm đích.
- **Công sức:** S–M. **Rủi ro:** không được làm như “kiếm lời trên thiên tai” → điểm Hạt chuyển thành quyên góp; phải phối hợp với Công ty Môi trường đô thị.

### 8. Lớp học Ve chai (trường học)
- **Pitch:** Bảng điều khiển giáo viên: mỗi lớp một “túi tích luỹ” chung, thi đua giữa lớp, thẻ bài học STEM tự sinh từ ảnh của lớp (“Lớp 6A tuần này tránh được 3,2 kg CO₂ = …”), và **đặt cọc – hoàn trả** chai nước trong căng‑tin.
- **Vì sao hợp:** 180 trường/54.000 học sinh; cuộc thi “Công dân toàn cầu, dẫn đầu giảm nhựa” cho THCS từ 2/2026 ([Báo Văn Hoá](https://baovanhoa.vn/chuyen-de/lan-toa-tinh-than-song-xanh-tu-cuoc-thi-giam-nhua-trong-truong-hoc-tai-hue-221480.html)); thùng phân loại trong trường chưa hiệu quả vì khó giám sát ([NNMT](https://nongnghiepmoitruong.vn/thung-rac-phan-loai-trong-truong-hoc--vi-sao-chua-hieu-qua-d772179.html)).
- **Cắm vào code:** giải Trường học xanh trong `Leaderboard` đã có → thêm cấp “lớp”; `Bag` dùng chung theo lớp; CT sinh bài học; DIY (#1) thành bài tập Công nghệ/Mỹ thuật.
- **Công sức:** M. **Rủi ro:** học sinh nhỏ không có điện thoại → giáo viên chụp; dữ liệu trẻ em (Luật bảo vệ dữ liệu cá nhân) → không lưu ảnh mặt, không lưu tên đầy đủ.

### 9. Chợ Tái Sinh (bán đồ DIY & đồ cũ còn dùng được)
- **Pitch:** Trước khi bán ký, AI hỏi “món này còn dùng được – đăng **cho/bán đồ cũ** không?” (quạt còn chạy, nồi còn tốt). Kèm gian hàng **sản phẩm DIY** của học sinh, Hội Yêu rác, nghệ nhân, trả bằng tiền hoặc Hạt.
- **Vì sao hợp:** văn hoá chợ đồ cũ mạnh (chợ Tây Lộc – [VinWonders](https://vinwonders.com/vi/wonderpedia/news/ghe-tham-8-khu-cho-hue-noi-tieng/)); Hội Yêu rác Huế đã bán đồ tái chế ([SGGP](https://www.sggp.org.vn/nguoi-tre-tu-te-voi-moi-truong-post802707.html)); `ewaste` 8.000đ/món theo ký nhưng một chiếc quạt còn chạy bán được hàng trăm nghìn.
- **Cắm vào code:** `Post` thêm `mode: "reuse"`; cùng bản đồ mờ 150m và QR bàn giao; CV phân loại “tái sử dụng vs tái chế”.
- **Công sức:** M–L. **Rủi ro:** cạnh tranh Chợ Tốt/Facebook; giao dịch tiền, đổi trả, lừa đảo; có thể lấy mất hàng của người thu gom → cho cô chú quyền **mua trước**.

### 10. Sự kiện Xanh (Festival Huế, Tết, Plogging)
- **Pitch:** “Chế độ sự kiện” trong một khung giờ/khu vực: trạm thu tạm, bảng đếm trực tiếp chiếu lên màn hình lớn (“Festival đã thu hồi 18.420 lon”), đội tình nguyện có bản đồ riêng; mùa Tết có thử thách “dọn nhà đón Tết” và đổi ve chai lấy **hoa giấy Thanh Tiên**.
- **Vì sao hợp:** Festival Huế diễn ra quanh năm (ví dụ Liên hoan Ẩm thực Chay 2026 – [Viet Nam News](https://vietnamnews.vn/life-style/1782347/hue-vegetarian-food-festival-2026-opens-promoting-green-living-cultural-values.html)); Hue Plogging 2025 gần 1.000 người ([Báo Văn Hoá](https://baovanhoa.vn/doi-song/thanh-pho-hue-gan-1000-nguoi-di-bo-nhat-rac-lam-sach-bien-139393.html)); trước Tết là đỉnh ve chai.
- **Cắm vào code:** `Challenge` có thời hạn + vùng; `Partner.tsx` có chế độ toàn màn hình; `Celebration` cho mốc tập thể.
- **Công sức:** S–M. **Rủi ro:** cần ban tổ chức đồng ý; chỉ đông người vài ngày → giá trị nằm ở truyền thông và thu hút người dùng mới.

### 11. Góc Hữu cơ (compost/bokashi)
- **Pitch:** Rác bếp chiếm phần lớn rác hộ gia đình nhưng app chưa đụng tới. Hướng dẫn ủ bokashi/compost theo tuần, nhật ký ảnh thùng ủ (AI xem độ ẩm, mốc), và **nối với vườn rau/nông trại Thuỷ Biều** để đổi phân lấy rau.
- **Vì sao hợp:** Hội Phụ nữ đã tập huấn ủ phân từ rác bếp ở An Đông; >750 tấn rác hữu cơ được gom làm compost ([Báo Văn Hoá](https://baovanhoa.vn/chuyen-de/hue-lan-toa-loi-song-xanh-tu-cac-mo-hinh-giam-nhua-cong-dong-230871.html)); Thuỷ Biều tái chế toàn bộ rác hữu cơ ([Báo Lào Cai](https://baolaocai.vn/xay-dung-diem-den-du-lich-khong-rac-thai-nhua-tai-thua-thien-hue-post388030.html)).
- **Cắm vào code:** loại `TxType` mới; cây (`Plant.tsx`) “được bón phân” khi ủ đều – một ẩn dụ rất đẹp; chuỗi tuần đã có sẵn cơ chế.
- **Công sức:** M. **Rủi ro:** khó xác minh (không có QR bàn giao) → Hạt thấp, theo chuỗi ảnh; mùi/ruồi trong nhà phố.

### 12. Rác nguy hại: Hỏi‑Đáp & Ngày thu hồi
- **Pitch:** Chụp pin, bóng đèn huỳnh quang, sạc dự phòng phồng, thuốc hết hạn, bình xịt → AI nói **cách cất an toàn** (dán băng keo cực pin, để trong hộp kín) và **ngày/điểm thu hồi gần nhất**; app gom nhu cầu theo phường để thuyết phục chính quyền/doanh nghiệp mở “ngày thu hồi nguy hại” hằng tháng.
- **Vì sao hợp:** rác nguy hại là nhóm phân loại kém nhất ở Huế ([Tạp chí Môi trường](https://vjol.info.vn/vea/article/download/133890/110034)); Việt Nam Tái Chế từng ngừng nhận pin (từ 10/2021), trong khi chiến dịch pin của Cocoon mở tới 96 điểm ([NNMT](https://nongnghiepmoitruong.vn/thu-hoi-pin-va-rac-thai-dien-tu-can-che-tai-manh-hon-d675124.html), [Brands Vietnam](https://www.brandsvietnam.com/24155-Cocoon-ben-bi-voi-du-an-thu-hoi-pin-cu-lam-nhung-viec-nho-toi-noi-toi-chon)) → mạng lưới chắp vá, cần chỉ đường.
- **Cắm vào code:** `battery` đã có `hazard: true` và chỉ cho mang tới điểm thu hồi → mở rộng thành nhóm `hazmat` nhiều loại; `Buyers` lọc điểm nhận nguy hại; CT trả lời câu hỏi “cái này vứt đâu?”.
- **Công sức:** S–M. **Rủi ro:** thông tin điểm thu hồi lỗi thời → phải có người cập nhật; AI phải không bao giờ khuyên tháo pin.

### 13. Ve chai Ơi qua Zalo (không cần cài app)
- **Pitch:** Người dân gửi ảnh vào **Zalo OA** → bot trả về giá ước tính, nút “Gọi cô chú tới lấy”. Đơn đổ thẳng vào bản đồ người thu gom.
- **Vì sao hợp:** người lớn tuổi ngại cài app (chính các tổ phải cài app giúp dân – [Báo Văn Hoá](https://baovanhoa.vn/chuyen-de/to-hop-tac-nghe-ve-chai-lan-toa-loi-song-xanh-154412.html)); Zalo là kênh liên lạc mặc định ở VN.
- **Cắm vào code:** webhook mới trong `server/index.ts` gọi lại `detect.ts`; tạo `Post` qua cùng logic store (cần backend thật – README đã định hướng Supabase).
- **Công sức:** M (demo bằng giao diện chat giả lập) / L (Zalo OA thật cần xác thực doanh nghiệp). **Rủi ro:** phụ thuộc chính sách Zalo, chi phí tin nhắn; lộ vị trí qua chat.

### 14. Cô chú nói, app làm (lệnh giọng nói)
- **Pitch:** App đã **đọc** được; bước tiếp là **nghe**: “Điểm kế tiếp ở đâu?”, “Hôm nay được bao nhiêu tiền?”, “Nhận đơn này”, “Báo tổ trưởng xe hỏng”. Claude hiểu giọng địa phương đã chuyển thành chữ.
- **Vì sao hợp:** tổ viên trung niên, mắt kém, tay bận kéo xe (nguồn như #13).
- **Cắm vào code:** Web Speech `SpeechRecognition` (vi‑VN) → CT phân loại ý định → gọi action có sẵn trong `useApp`; phản hồi qua `voice.ts`. Nút micro to trong `Trip`, `CollectorMap`.
- **Công sức:** S–M. **Rủi ro:** nhận dạng giọng Huế kém, ồn đường phố; SpeechRecognition không có trên mọi trình duyệt (Chrome Android thì có).

### 15. Chỉ số giá ve chai Huế
- **Pitch:** Mỗi check‑in QR tại vựa ghi lại giá thật → “Giá ve chai hôm nay” theo loại, theo phường, có xu hướng tuần; widget nhúng cho báo địa phương.
- **Vì sao hợp:** giá biến động, người dân hay bị ép giá; README ghi giá vựa hiện là dữ liệu minh hoạ.
- **Cắm vào code:** `priceBoard` của `Buyer` + `Tx` dropoff; biểu đồ tái dùng từ `Earnings`.
- **Công sức:** S. **Rủi ro:** vựa không muốn công khai giá; ít dữ liệu ban đầu.

### 16. Quỹ Tấm lòng (Hạt → an sinh cho cô chú)
- **Pitch:** Hộ gia đình đổi Hạt thành **áo mưa, găng tay, khám sức khoẻ, bảo hiểm tai nạn** cho tổ ve chai; nhà tài trợ EPR “nhân đôi” đóng góp. Cô chú thấy tên người góp (ẩn danh tuỳ chọn).
- **Vì sao hợp:** huy hiệu “Tấm lòng vàng” và chế độ *Tặng* đã có; nhu cầu sức khoẻ có thật (xem #5); EPR cần câu chuyện tác động xã hội.
- **Cắm vào code:** một mốc quà đặc biệt trong `Rewards`; `Team.tsx` hiện quỹ của tổ; `Partner.tsx` hiện phần đồng tài trợ.
- **Công sức:** S. **Rủi ro:** quản lý tiền quỹ → qua Hội Phụ nữ/đối tác có pháp nhân, minh bạch.

### 17. Điểm đen → Hue‑S, và “Năm xanh của bạn” (Wrapped)
- **Pitch:** (a) Chụp bãi rác tự phát → AI tách “phần có giá” cho người thu gom và chuyển phần còn lại thành phản ánh Hue‑S. (b) Cuối năm/Tết sinh **thẻ chia sẻ** kiểu “Wrapped”: số lon, số cây tương đương, khu phố hạng mấy.
- **Vì sao hợp:** Huế đã nối camera AI với Hue‑S ([VnEconomy](https://vneconomy.vn/ai-giam-sat-rac-thai-hue-chuyen-tu-xu-ly-bi-dong-sang-quan-ly-chu-dong.htm)); thẻ chia sẻ là cách tăng người dùng rẻ nhất.
- **Cắm vào code:** `impactEquivalents()` + `statsFrom()` đã tính sẵn số liệu → render canvas ảnh; điểm đen là `Post` loại mới.
- **Công sức:** S. **Rủi ro:** Hue‑S chưa có API mở → bản demo chỉ tạo deep‑link/biểu mẫu.

---

## 4. Top 5 cho demo hackathon (wow × khả thi trong vài ngày)

| Hạng | Ý tưởng | Vì sao chọn | Demo 30 giây |
|:-:|---|---|---|
| 1 | **Xưởng Tái Sinh** (+ gói di sản Thanh Tiên) | Đúng ví dụ người dùng muốn; cảm xúc; dùng ngay ảnh đã chụp | Chụp đống có hộp sữa + lọ thuỷ tinh → “3 ý tưởng cho bạn” → hoa giấy Thanh Tiên từ hộp sữa → ảnh thành phẩm → confetti +Hạt |
| 2 | **Săn nhãn hàng EPR** | Câu chuyện **tiền thật** (NĐ 05/2025), chỉ cần mở rộng prompt | Chụp → mỗi lon hiện logo thương hiệu → đổi vai Đối tác → biểu đồ thu hồi theo nhãn hàng |
| 3 | **Hộ chiếu Di sản Xanh** | Rất “Huế”, giám khảo nhớ lâu; chạy offline bằng YOLO | Vai Du khách (EN) → bỏ lon ở trạm Đại Nội → con dấu triện hiện lên hộ chiếu |
| 4 | **Lá chắn an toàn** | Nhân văn, làm trong 1 ngày, khoe được giọng nói | Ảnh có kính vỡ → ghim cảnh báo trên bản đồ thu gom → app đọc to lời nhắc |
| 5 | **Gán nhãn kiếm Hạt** | Cho thấy chiến lược dữ liệu dài hạn, khớp với `ml/` | Sửa khung AI đếm sai → “+5 Hạt, AI Huế đã học 1.537 ảnh” |

Dự bị: **Chế độ Sau lũ** (nếu demo vào mùa lũ tháng 10–11, rất đúng thời điểm).

---

## 5. Xưởng Tái Sinh – phác thảo user flow

```
[Scan.tsx] chụp ảnh
   │  (CV qua /api/detect hoặc YOLO trên máy)
   ▼
[Result.tsx] price tag + tổng tiền
   │  nút mới: "♻️ Tự làm đồ mới"  (cạnh "Đăng cho người thu gom" / "Tự mang tới vựa")
   ▼
[Diy.tsx] Vật liệu phát hiện: 3 hộp sữa · 2 lọ thuỷ tinh · 1 chai PET
   │  Gợi ý xếp hạng: (1) khớp vật liệu (2) đồ vựa không mua được ưu tiên (3) độ khó / thời gian / độ tuổi
   │  Mỗi thẻ: ảnh minh hoạ · ⏱ 30 phút · 👶 cần người lớn · "Dùng: 3/3 hộp sữa"
   │  Ghi chú: "Lon nhôm của bạn đáng 1.260đ, nên để bán/tặng cô chú nhé"
   ▼
[DiyDetail.tsx] Bước 1…n (ảnh/hình vẽ, dụng cụ, đọc to bằng voice.ts)
   │  Hộp ⚠️ An toàn luôn hiển thị (xem bên dưới)
   ▼
Chụp ảnh thành phẩm
   │  CV kiểm tra: ảnh có phải sản phẩm làm từ đúng vật liệu? + aHash chống ảnh trùng/ảnh mạng
   ▼
Chia sẻ: thẻ ảnh "Trước → Sau" (canvas), Zalo/Facebook, hoặc đăng lên Chợ Tái Sinh (#9)
   ▼
[Celebration] +Hạt (Tx type "diy"), huy hiệu "Bàn tay vàng", tiến độ thử thách tuần
```

**Hạt cho DIY:** cố định thấp (ví dụ 15–30 Hạt), tối đa 2 lần/tuần, **thấp hơn** tặng cho cô chú để không làm lệch động cơ; thưởng thêm khi bài chia sẻ được hàng xóm “tim”.

**Cảnh báo an toàn bắt buộc theo vật liệu** (cứng trong code, không để AI tự quyết):
| Vật liệu | Quy tắc |
|---|---|
| `can`, `metal` | Mép cắt rất sắc: găng tay, dũa mép/gấp mép, trẻ em chỉ trang trí, người lớn cắt |
| `glass` | Không tự cắt chai bằng dây đốt/lửa; chỉ dùng chai nguyên (lọ đèn, bình hoa) |
| `pet`, `hdpe` | **Không đun chảy/đốt nhựa ở nhà** (khói độc); không dùng chai PET tái sử dụng đựng đồ nóng/thực phẩm lâu ngày |
| `tetra` | Rửa, phơi khô kỹ (sữa còn sót sẽ mốc) |
| `battery`, `ewaste` | **Không có DIY** – chỉ chỉ đường tới điểm thu hồi |
| Dụng cụ | Dao rọc giấy, súng keo nóng, khoan → gắn nhãn “cần người lớn” |

**Cắm vào code (cụ thể):**
- `src/lib/diyGuides.ts`: thư viện hướng dẫn tĩnh `{id, title, materials: Partial<Items>, steps[], tools[], difficulty, minutes, ageMin, safety[], heritage?: boolean, source, license}` → chạy **offline** với kết quả YOLO.
- `server/diy.ts` + `POST /api/diy`: Claude (structured output, như `detect.ts`) nhận `items` + ngôn ngữ, **chọn và cá nhân hoá** từ thư viện (đổi số lượng, gợi ý kết hợp) thay vì viết tự do; chỉ khi không có mẫu khớp mới sinh hướng dẫn mới, gắn nhãn “AI gợi ý – chưa kiểm duyệt”.
- `types.ts`: `TxType` thêm `"diy"`; `gamification.ts`: `BONUS.diy`, huy hiệu mới; i18n: thêm chuỗi vào hệ thống hiện có (`npm run i18n:check`).
- Route lười tải `Diy`, `DiyDetail` giống các màn khác.

**Nguồn nội dung hướng dẫn:**
| Nguồn | Ưu | Nhược / bản quyền |
|---|---|---|
| **Tự tuyển chọn & viết lại** (15–20 mẫu cho 10 lớp vật liệu), đội tự chụp ảnh minh hoạ | Kiểm soát an toàn, giọng Huế, không vướng bản quyền | Tốn công ban đầu |
| **Claude sinh** (cá nhân hoá từ mẫu, hoặc sinh mới) | Linh hoạt, song ngữ, theo đúng số lượng vật liệu | Có thể bịa bước không làm được → chỉ “chọn & sửa” từ thư viện, gắn nhãn khi sinh mới, cho người dùng báo lỗi |
| **Nghệ nhân/đối tác Huế** (Thanh Tiên, làng Sình, Hội Yêu rác Huế, giáo viên Công nghệ) | Nội dung độc quyền, có “hồn”, có câu chuyện cho truyền thông | Cần thoả thuận ghi công/chia sẻ lợi ích |
| **Bài báo/blog tiếng Việt** (Hello Bacsi, Điện máy XANH, Tuổi Trẻ…) | Ý tưởng phổ biến, người VN quen | **Có bản quyền** → chỉ lấy ý tưởng và **dẫn link**, không chép chữ/ảnh |
| **Instructables** ([ví dụ](https://www.instructables.com/Plastic-Bottles/)) | Kho khổng lồ | Giấy phép **do từng tác giả chọn**, nhiều bài là CC BY‑NC‑SA → không dùng được nếu app có thu phí/quảng cáo; kiểm tra từng bài, ghi nguồn |
| **Precious Plastic** (cộng đồng mã nguồn mở; từng có nhóm ở [Đà Nẵng](https://oivietnam.com/?p=28011), [Hà Nội](https://saigoneer.com/saigon-environment/20575-dr-plastic,-the-hanoi-duo-who-give-new-life-to-single-use-plastic)) | Hướng dẫn máy băm/ép nhựa cho trường, xưởng | Không phải DIY tại nhà (cần máy, có khói) → chỉ cho chương trình trường học/xưởng có giám sát; kiểm tra giấy phép trên trang gốc |

---

## 6. Rủi ro chung & cách giảm
- **Trùng với mGreen/TVA:** định vị là đối tác (AI định giá, DIY, du lịch, EPR) chứ không thay app thu gom của họ; mời tổ ve chai thử chế độ Tổ.
- **Lấy mất thu nhập người thu gom:** mọi tính năng DIY/chợ đồ cũ ưu tiên đồ **không có giá** và cho cô chú quyền ưu tiên.
- **“Cày Hạt”:** DIY và compost không có QR bàn giao → Hạt thấp, giới hạn theo tuần, kiểm tra ảnh bằng CV + aHash.
- **Chi phí Claude:** gom ảnh nhỏ, cache kết quả DIY theo tổ hợp vật liệu, dùng YOLO trước, CV chỉ khi cần (logo, nguy hiểm).
- **Quy định EPR đang thay đổi:** ghi rõ năm văn bản trong bảng Đối tác; đối chiếu NĐ 05/2025 với văn bản mới hơn trước khi pitch cho doanh nghiệp.
- **Dữ liệu cá nhân:** ảnh trong nhà, trẻ em ở trường, vị trí → giữ nguyên nguyên tắc “vòng tròn 150m”, opt‑in khi dùng ảnh để huấn luyện.
