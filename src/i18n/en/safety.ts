/** Lá chắn an toàn + màn Tác động (Impact). */
export const EN_SAFETY: Record<string, string> = {
  // Hazards
  "Thuỷ tinh vỡ": "Broken glass",
  "Kim loại sắc cạnh": "Sharp metal",
  "Kim tiêm, vật y tế": "Needles, medical waste",
  "Bình gas, bình xịt": "Gas canister, aerosol",
  "Pin phồng, sạc dự phòng hỏng": "Swollen battery, broken power bank",
  "Hoá chất, sơn, thuốc trừ sâu": "Chemicals, paint, pesticide",
  "Có thuỷ tinh vỡ — mang găng tay dày, không bốc bằng tay trần.": "Broken glass here. Wear thick gloves and don't pick it up bare-handed.",
  "Có kim loại sắc cạnh — đeo găng, không nhét vào bao mỏng.": "Sharp metal here. Wear gloves and don't stuff it into a thin bag.",
  "Có kim tiêm — không chạm tay, chỉ nhận khi đã được đựng trong chai nhựa cứng có nắp.":
    "Needles here. Don't touch them. Only accept them sealed in a hard plastic bottle with a cap.",
  "Có bình gas hoặc bình xịt — không đâm thủng, không để gần lửa hay nắng gắt.": "Gas or aerosol cans here. Don't puncture them; keep them away from flames and strong sun.",
  "Có pin phồng — có thể bốc cháy. Không ép, không bỏ chung bao.": "Swollen battery here. It can catch fire. Don't crush it or bag it with other items.",
  "Có can hoá chất — không ngửi, không đổ chung, để xa thức ăn.": "Chemical containers here. Don't sniff or mix them; keep them away from food.",
  "Gói mảnh vỡ bằng giấy báo, dán băng keo và ghi chữ “KÍNH VỠ”.": "Wrap the shards in newspaper, tape it up and write “BROKEN GLASS” on it.",
  "Bẻ cong mép sắc vào trong hoặc bọc bằng bìa carton.": "Bend sharp edges inward or wrap them in cardboard.",
  "Cho kim tiêm vào chai nhựa cứng, đậy nắp, dán băng keo. Không trộn vào ve chai.": "Put needles in a hard plastic bottle, cap it and tape it. Never mix them with recyclables.",
  "Xịt hết, không đục lỗ. Để riêng, xa nguồn nhiệt.": "Empty it fully, don't puncture it. Keep it separate and away from heat.",
  "Dán băng keo hai cực, để trong hộp kín, mang tới điểm thu hồi pin.": "Tape both terminals, keep it in a closed box and take it to a battery drop-off point.",
  "Đậy chặt nắp, giữ nguyên nhãn, để riêng khỏi ve chai.": "Close the lid tightly, keep the label on and store it apart from recyclables.",
  "Lá chắn an toàn cho cô chú ve chai": "Safety Shield for waste pickers",
  "Có gì nguy hiểm không? Đánh dấu để người thu gom mang găng, dụng cụ trước khi tới.":
    "Anything dangerous? Flag it so the collector brings gloves and tools before coming.",
  "AI phát hiện": "Detected by AI",
  "AI đã đánh dấu sẵn {n} mối nguy từ ảnh — bạn kiểm tra lại nhé.": "AI pre-flagged {n} hazard(s) from the photo. Please double-check.",
  "Chuẩn bị:": "Prepare:",
  "Cảnh báo an toàn — cần cẩn thận": "Safety warning: take care",
  "Lưu ý an toàn": "Safety note",
  "Lá chắn an toàn: đánh dấu kính vỡ, kim tiêm, pin phồng trước khi giao": "Safety Shield: flag broken glass, needles and swollen batteries before handover",
  "Ghim ⚠️ báo trước điểm có kính vỡ, kim tiêm, pin phồng": "⚠️ pins warn ahead about broken glass, needles and swollen batteries",

  // Route benchmark
  "+{p}% thu nhập": "+{p}% income",
  "so với đi nhà gần nhất trước ({v}) — cùng thời gian, cùng sức chở.": "vs. visiting the nearest house first ({v}), with the same time and the same load.",
  "{n} điểm có cảnh báo an toàn — nhớ mang găng tay.": "{n} stop(s) have safety warnings. Bring gloves.",

  // Impact
  "Xem tác động (Impact)": "See the impact",
  "Tác động": "Impact",
  "Tác động của Ve Chai Ơi": "Ve Chai Ơi's impact",
  "Mỗi tấm ảnh giữ ve chai khỏi bãi rác — và đưa tiền tới tay cô chú ve chai":
    "Every photo keeps recyclables out of landfill and puts money in waste pickers' hands",
  "Ba chỉ số chúng tôi tối ưu: rác được tái chế, thu nhập người thu gom, và an toàn khi thu gom.":
    "The three numbers we optimise: waste recycled, collector income, and collector safety.",
  "Ve chai được tái chế / tháng": "Recyclables recovered / month",
  "{n} hộ thí điểm": "{n} pilot households",
  "CO₂ tránh được / tháng": "CO₂ avoided / month",
  "theo hệ số tái chế từng loại": "using per-material recycling factors",
  "Thu nhập người thu gom": "Collector income",
  "trung bình mỗi ngày": "average per day",
  "Cảnh báo an toàn gửi trước": "Safety warnings sent ahead",
  "{n} mối nguy nặng": "{n} severe hazards",
  "Vấn đề có thật ở Huế": "The real problem in Huế",
  "10–12 tấn/ngày": "10–12 tonnes/day",
  "rác nhựa và nilon thải ra ở Huế — phần lớn là thứ vựa ve chai vẫn mua được nếu được phân loại.":
    "of plastic and plastic-bag waste in Huế. Much of the plastic is something scrap yards would still buy if it were sorted.",
  "246 người nhặt rác": "246 waste pickers",
  "được khảo sát ở TP.HCM: bệnh da, phổi, chấn thương do vật sắc là phổ biến. Người thu gom không biết trước trong bao có gì.":
    "surveyed in Ho Chi Minh City: skin and lung disease and injuries from sharp objects are common. Collectors never know what's inside a bag.",
  "Khó nhất": "Hardest to sort",
  "rác nguy hại hộ gia đình (pin, bình xịt, hoá chất) là nhóm người dân Huế phân loại sai nhiều nhất.":
    "household hazardous waste (batteries, aerosols, chemicals) is the category Huế residents sort wrongly most often.",
  "Nguồn": "Source",
  "App tạo tác động thế nào": "How the app creates impact",
  "Chụp ảnh → AI đếm và định giá": "Snap a photo → AI counts and prices it",
  "Người dân biết đống đồ đáng bao nhiêu, nên giữ lại thay vì vứt. AI chạy ngay trên máy, không cần mạng.":
    "People see what their pile is worth, so they keep it instead of binning it. The AI runs on the phone, no internet needed.",
  "Đánh dấu mối nguy trước khi giao": "Flag hazards before handover",
  "Kính vỡ, kim tiêm, pin phồng được báo trước; người thu gom mang găng, giọng nói đọc cảnh báo.":
    "Broken glass, needles and swollen batteries are reported ahead; collectors bring gloves and hear spoken warnings.",
  "Lộ trình tối ưu cho người thu gom": "Optimal routes for collectors",
  "Chọn điểm và thứ tự đi để thu nhập cao nhất mà không quá tải, kết thúc ở vựa trả giá tốt.":
    "Picks which stops to visit and in what order for the most income without overloading, ending at the best-paying yard.",
  "Chỉ tính khi quét QR bàn giao": "Counted only on QR handover",
  "Hạt xanh và số liệu EPR chỉ cộng khi người thu gom/vựa xác nhận — không tự khai.":
    "Green Seeds and EPR data only count once a collector or yard confirms. No self-reporting.",
  "Nếu mở rộng ra cả thành phố": "Scaling up to the whole city",
  "Số hộ tham gia": "Participating households",
  "tấn tái chế / năm": "tonnes recycled / year",
  "tấn CO₂e / năm": "tonnes CO₂e / year",
  "tỷ": "bn",
  "đồng cho người thu gom / năm": "VND to collectors / year",
  "Giả định: mỗi hộ {kg}/tháng như dữ liệu thí điểm; giá trị ≈{v}/kg theo giá vựa tham khảo; CO₂ ≈{c} kg/kg theo thành phần ve chai.":
    "Assumptions: {kg}/household/month as in pilot data; value ≈{v}/kg at reference yard prices; CO₂ ≈{c} kg/kg for the pilot material mix.",
  "Cách chúng tôi đo": "How we measure",
  "mỗi kg được ghi khi người thu gom quét mã QR bàn giao và khi vựa cân. Ảnh trùng bị phát hiện bằng hash. Số liệu trong bản demo là minh hoạ; khi chạy thật, mọi con số trên lấy từ giao dịch đã xác minh.":
    "every kg is logged when the collector scans the handover QR and when the yard weighs it. Reused photos are caught by image hashing. Numbers in this demo are illustrative; in production every figure comes from verified transactions.",
  "Tác động đo được, không tự khai": "Measured impact, not self-reported",
  "Rác tái chế được vẫn ra bãi chôn lấp, còn người thu gom làm việc thiếu an toàn và thiếu thông tin.":
    "Recyclable waste still ends up in landfill, while collectors work unsafely and without information.",
  "Môi trường: tấn ve chai được tái chế, CO₂ tránh được": "Environment: tonnes recycled, CO₂ avoided",
  "Sinh kế: thu nhập của người thu gom": "Livelihood: waste-picker income",
  "An toàn: cảnh báo mối nguy trước khi tới lấy": "Safety: hazard warnings before pickup",
  "Kéo thanh “Số hộ tham gia” để xem dự phóng": "Drag the “Participating households” slider to see the projection",
};
