# Checklist nộp bài

## Hạn nộp (đối chiếu lại trên Devpost — trang chặn đọc tự động nên chưa kiểm được bản gốc)

| Cuộc thi | Hạn nộp | Giờ Việt Nam | Ghi chú |
|---|---|---|---|
| **SLAY HACKS** — slayy-hacks.devpost.com | 7/12/2026, 17:00 EST | **05:00 sáng thứ Ba 8/12/2026** | Chấm 8–14/12, công bố 16/12. Chỉ học sinh/sinh viên. Có giải $500 cho đội toàn người lần đầu thi. |
| **Arbiter Hacks V1** — arbiter-hacks-v1.devpost.com | 20/12/2026, 21:00 PST (một nguồn ghi 21/12) | **12:00 trưa thứ Hai 21/12/2026** | Nộp vào track **Rethinking Waste**. Học sinh, sinh viên từ 13 tuổi, đội tối đa 4 người. |

👉 Nên nộp **trước hạn ít nhất 24 giờ**: Devpost hay nghẽn vào phút chót.

## Đã xong
- ✅ GitHub: https://github.com/quocbao271207/ve-chai-oi (CI xanh)
- ✅ Demo: https://ve-chai-oi.vercel.app (Vercel tĩnh, đã nối GitHub — mỗi lần push lên `main` sẽ tự deploy lại)

## Việc bạn cần tự làm (cần tài khoản của bạn)

### 1. Đưa code lên GitHub
Thư mục đã `git init` (nhánh `main`), có `.gitignore` loại bỏ khoảng 1,2 GB dữ liệu ML. Repo còn khoảng 15 MB.
```bash
git add -A
git commit -m "Ve Chai Ơi! — hackathon submission"
gh repo create ve-chai-oi --public --source . --push
```

### 2. Deploy để giám khảo bấm là chạy

**Cách A — có AI Claude (khuyên dùng, nhận diện đống ve chai tốt nhất):** Render.com → New → Web Service → chọn repo.
- Build command: `npm install --include=dev && npm run build`
- Start command: `npm start`
- Environment: `ANTHROPIC_API_KEY=...` (tuỳ chọn thêm `DETECT_RATE_MAX=30`)
- Vào Anthropic Console đặt **giới hạn chi tiêu** (ví dụ $20/tháng). Server đã giới hạn 30 ảnh / 10 phút cho mỗi IP.

**Cách B — tĩnh, miễn phí, không cần khoá:** Vercel → Import repo (đã có `vercel.json`), hoặc Netlify (đã có `netlify.toml`). App tự dùng AI chạy trên máy.
⚠️ Model trên máy **đếm kém với đống dày** (trên 8 ảnh mẫu chỉ nhận ra 0–5 vật). Nếu chọn cách B, hãy hướng dẫn giám khảo dùng ảnh mẫu "Đống máy tính cũ" hoặc chụp 1–4 chai/lon.

### 3. Quay video (kịch bản: `submission/video-script.md`)
Tải lên YouTube (chế độ Unlisted cũng được). Kiểm tra giới hạn độ dài video của từng cuộc thi.

### 4. Điền Devpost
- SLAY HACKS: dán từ `submission/devpost-slay-hacks.md`
- Arbiter (track Rethinking Waste): dán từ `submission/devpost-arbiter-rethinking-waste.md`
- Điền link demo, GitHub và video vào cả hai bài và vào `README.md` (dòng "Live demo").
- Ảnh chụp màn hình: màn Kết quả (khung giá), Lá chắn an toàn, bản đồ người thu gom có ghim ⚠️, lộ trình, màn Tác động.

### 5. Kiểm tra luật trước khi nộp
- [ ] Có nhận thí sinh ở Việt Nam không?
- [ ] Có được nộp **cùng một dự án** cho hai cuộc thi không?
- [ ] Dự án bắt đầu 10/11/2026: có nằm trong thời gian sự kiện không? (Slay từ 7/11, Arbiter từ 20/10)
- [ ] Yêu cầu về video: độ dài, bắt buộc hay không
- [ ] Ghi rõ dùng Claude API và các dataset công khai (có trong README)
