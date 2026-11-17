# Ve Chai Ơi! ♻️

**Chụp một tấm ảnh, biết ngay đống ve chai đáng giá bao nhiêu, rồi đưa nó tới đúng người cần.**

Ứng dụng kết nối hộ gia đình với người thu gom ve chai: AI nhận diện và định giá phế liệu từ ảnh, bản đồ điểm nóng, tối ưu lộ trình cho người thu gom, và hệ thống Hạt xanh, quà theo mốc để tạo thói quen phân loại rác. Giai đoạn thí điểm tại **TP. Huế**.

## Chạy thử

```bash
npm install
npm run dev
```

- Web: http://localhost:5173 (API chạy cùng ở cổng 8787)
- **AI nhận diện ảnh thật:** chép `.env.example` thành `.env` rồi điền `ANTHROPIC_API_KEY`. Không có khoá, app vẫn chạy đầy đủ với **ảnh mẫu** và **chế độ nhập tay**.
- Bản production: `npm run build`, rồi `npm start` (một server phục vụ cả web lẫn API).

Trên máy tính, app hiển thị trong khung điện thoại. Panel bên trái **đổi theo màn hình đang mở**: màn này giải quyết vấn đề gì, 2–3 điểm chính, gợi ý bấm thử, kèm dãy chip để nhảy giữa các tính năng. Panel cũng cho phép đổi **ngôn ngữ (Tiếng Việt / English)**, đổi vai trò (Người dùng / Người thu gom / Đối tác) và khôi phục dữ liệu demo.

Kiểm tra chuỗi chưa dịch: `npm run i18n:check`.

## Tính năng

### Người dùng (hộ gia đình, cửa hàng)
| | |
|---|---|
| 📸 **Chụp & định giá** | Camera hoặc chọn ảnh từ thư viện. Claude nhận diện 8 loại phế liệu, trả về số lượng và khung bao; app gắn **price tag** lên từng cụm và tính tổng tiền, khối lượng, CO₂ tránh được. Người dùng sửa được số lượng nếu AI đếm sai. |
| 🚚 **Đăng lên cho người thu gom** | Chọn *Tặng cô chú* (+20% Hạt) hoặc *Bán*, chọn khung giờ, ghim vị trí. **Bản đồ công khai chỉ hiện vòng tròn ~150m**; địa chỉ chính xác chỉ mở cho người đã nhận chuyến. |
| 🛡️ **Tự mang tới điểm thu mua** | Không cần chia sẻ địa chỉ: so sánh giá giữa các vựa gần đó (vựa nào trả nhiều nhất cho đúng đống đồ của bạn, vựa nào không nhận loại gì), chỉ đường, rồi check-in bằng QR tại vựa đối tác (+30% Hạt). |
| 🔄 **Theo dõi bài đăng** | Đang chờ, đã có người nhận (kèm thời gian dự kiến), hoàn tất. Mã QR bàn giao để xác nhận, chống "chụp ảo" lấy điểm. |

### Mới ở bản 3 (bản nộp hackathon)
- 🛡️ **Lá chắn an toàn**: AI phát hiện kính vỡ, kim loại sắc, kim tiêm, bình gas, pin phồng, hoá chất trong ảnh. Người dân xác nhận và nhận hướng dẫn đóng gói an toàn; người thu gom thấy ghim ⚠️ trên bản đồ và nghe đọc to cảnh báo khi tới điểm.
- 🌍 **Màn Tác động** (`/impact`): tấn ve chai tái chế, CO₂, thu nhập người thu gom, cảnh báo an toàn, kèm nguồn dẫn và thanh dự phóng khi mở rộng.
- 🚀 Deploy tĩnh (Vercel/Netlify) không cần API: app tự dùng AI trên máy. Server có giới hạn tần suất gọi AI. Hồ sơ nộp bài nằm trong `submission/`.

### Mới ở bản 2
- 🌐 **Song ngữ Việt / Anh**: đổi ngay trong app; AI trả lời phần mô tả theo ngôn ngữ đang chọn.
- 🧺 **Túi tích luỹ**: cộng dồn nhiều lần chụp, đủ **5kg** mới đăng. Các tổ thu gom ở Huế đã đề nghị chỉ nhận đơn từ 5–10kg.
- 🧃 **Hộp giấy sữa (Tetra Pak)** và 🔋 **pin cũ (rác nguy hại)**: không có giá bán vựa nhưng vẫn có Hạt; pin không giao cho người thu gom, chỉ mang tới điểm thu hồi.
- 🛡️ **Chống dùng lại ảnh**: hash ảnh (aHash) để phát hiện ảnh trùng, kết hợp cơ chế chỉ cộng Hạt khi quét QR.
- 👥 **Chế độ Tổ** cho người thu gom: tổ trưởng bấm một nút để chia toàn bộ đơn cho các thành viên (ưu tiên đơn giá trị cao, người gần nhất, cân theo sức chở), mô phỏng mô hình tổ hợp tác ve chai công nghệ ở Huế.
- 🔊 **Đọc to bằng giọng nói** (Web Speech API): điểm tiếp theo, tình hình bản đồ và tình hình tổ, dành cho các cô chú lớn tuổi.
- ⚖️ **Bỏ qua đơn nhỏ** (2kg/5kg) trên bản đồ và khi gợi ý lộ trình.
- 🏫 **Giải Trường học xanh** trong bảng xếp hạng.
- 🏢 **Bảng điều khiển Đối tác (EPR)**: sản lượng, giao dịch xác minh QR, thu nhập người thu gom, % đóng góp vào tỷ lệ tái chế bắt buộc (NĐ 05/2025), bản đồ theo khu, nhật ký truy xuất và xuất CSV.
- ⚡ Tách bundle theo màn hình (lazy routes), có manifest để cài như app (PWA).
- 🤖 **Thư mục `ml/`**: so sánh dataset công khai (TACO, Drinking Waste, Roboflow, pLitterStreet có ảnh Việt Nam…), bảng ánh xạ 10 lớp, script chuyển đổi sang YOLO, train YOLO11n chạy trên điện thoại, và `eval_detector.py` đo sai số đếm của AI hiện tại. Xem [ml/README.md](ml/README.md).
- 📱 **AI chạy ngay trên máy**: model YOLO11n tự huấn luyện trên 10.323 ảnh công khai ([ml/DATASETS.md](ml/DATASETS.md)), chạy trong trình duyệt bằng onnxruntime-web. Không có khoá AI hoặc mất mạng, app vẫn nhận diện được (~0,3 giây/ảnh) thay vì bắt nhập tay.

### Gamification
- **Hạt xanh**: tính theo từng loại phế liệu, cộng thêm khi tặng, khi tự mang tới vựa, khi giữ chuỗi tuần và khi làm thử thách tuần. Chỉ cộng khi người thu gom hoặc vựa quét mã xác nhận.
- **Cây lớn dần**: 7 cấp, từ Hạt mầm đến Rừng xanh, cây minh hoạ thay đổi theo từng cấp.
- **Mốc quà cố định**: con đường quà kiểu "path", gồm 8 mốc từ 100 đến 5.000 Hạt (voucher cà phê, đi chợ, xe công nghệ, túi canvas, bình giữ nhiệt, cây giống, workshop). Nhận quà sẽ có voucher kèm mã và QR trong ví.
- **Huy hiệu**: 10 huy hiệu có vòng tiến độ (Vua lon, Tấm lòng vàng, Chuỗi 4 tuần, Giảm 50kg CO₂…).
- **Chuỗi tuần xanh**: tính theo tuần chứ không theo ngày, vì phế liệu tích luỹ theo tuần.
- **Thử thách tuần** xoay vòng (×2 Hạt cho lon nhôm, carton…), **bảng xếp hạng** hàng xóm và giữa các khu, quy đổi tác động ra số cây xanh, số km xe máy.
- Màn ăn mừng có confetti, đếm điểm, báo lên cấp, huy hiệu và quà mới mở khoá.

### Người thu gom
- **Bản đồ điểm nóng**: các bài đăng được khoanh thành vùng màu theo giá trị. Zoom xa thấy vùng và chấm nhỏ; zoom gần thấy ghim ghi số tiền ước tính. Lọc theo đồ tặng hoặc theo loại phế liệu; bật/tắt lớp vựa.
- **Gợi ý lộ trình tối ưu**: chọn phương tiện (đi bộ, xe đạp, ba gác, mỗi loại có sức chở khác nhau) và quỹ thời gian. Thuật toán giải **bài toán Orienteering có ràng buộc tải trọng**: chọn *tập điểm* và *thứ tự đi* để thu nhập cao nhất mà vẫn kịp giờ, không quá tải, rồi kết thúc tại vựa đối tác để bán. Tuyến đường lấy theo đường phố thật từ OSRM/OpenStreetMap.
- **Chạy chuyến**: điểm tiếp theo, địa chỉ đã mở, ghi chú, chỉ đường, quét mã bàn giao. Người dùng được cộng Hạt ngay khi quét.
- **Thu nhập**: mục tiêu ngày, biểu đồ 7/14 ngày, thu nhập trên giờ.

## Kiến trúc

```
src/
  lib/          materials (giá, CO₂, Hạt) · gamification · routing (orienteering + hotspot) · store (zustand, lưu localStorage) · seed (dữ liệu Huế)
  components/   UI kit · bản đồ Leaflet · cây · màn ăn mừng
  screens/      user/* · collector/* · Onboarding
server/
  index.ts      Express: /api/health, /api/detect
  detect.ts     Claude (claude-opus-5-5) vision + structured outputs → JSON {material, count, box}
```

- React 19, Vite, Tailwind v4, Motion, React-Leaflet, Zustand.
- Đổi tỉnh: sửa `src/lib/region.ts` (tâm bản đồ, giới hạn, vùng thí điểm, các khu) và `src/lib/seed.ts`.
- Giá vựa, tên đối tác, người thu gom, bài đăng là **dữ liệu minh hoạ**. Bản thật lấy giá từ bảng giá vựa đối tác.

## Kịch bản demo 3 phút

1. **Onboarding** → chọn *Hộ gia đình*. Trang chủ có cây cấp 3, 520 Hạt, chuỗi 3 tuần.
2. Bấm nút camera → chọn ảnh mẫu thật **"Túi ve chai trong nhà"** hoặc **"Đống chai nhựa"** → AI (máy chủ, hoặc model YOLO ngay trên máy) khoanh từng vật, gắn một price tag cho mỗi loại, tính tổng tiền. Ảnh mẫu là ảnh thật từ Wikimedia Commons ([public/samples/CREDITS.md](public/samples/CREDITS.md)).
3. Chọn **"Tự mang tới điểm thu mua"** → so sánh giá các vựa → *Check-in tại vựa* → *Mô phỏng: vựa đã quét mã* → confetti, +Hạt, huy hiệu **Chuỗi 4 tuần**, mở khoá quà **600 Hạt**.
4. **Quà tặng** → con đường quà → nhận voucher (có mã và QR).
5. Chụp lại ảnh mẫu khác → **"Đăng lên cho người thu gom"** → chọn *Tặng* → đăng. Khoảng 7 giây sau, Cô Lan nhận chuyến (mô phỏng).
6. Đổi vai trò sang **Người thu gom** → bản đồ điểm nóng → **Gợi ý lộ trình** (xe đạp, 1h30) → *Bắt đầu* → quét mã từng điểm → *Đã bán xong* → màn Thu nhập.

## Hướng phát triển
- Đồng bộ nhiều thiết bị (Supabase/Postgres + PostGIS + Realtime) thay cho localStorage.
- Model on-device (YOLO fine-tune trên dữ liệu TACO và ảnh do người dùng sửa nhãn) để định giá offline.
- Giao diện giọng nói, chữ to cho người thu gom lớn tuổi; vai trò "trưởng nhóm" phân chuyến cho người không có smartphone.
- Dữ liệu truy xuất (ai gom, ở đâu, bao nhiêu kg) phục vụ báo cáo EPR cho nhà sản xuất bao bì.
