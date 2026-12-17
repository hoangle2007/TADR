# Ôn Tập Tiếng Anh Đầu Ra — Cambridge KET 6 Studio

Ứng dụng web ôn luyện Tiếng Anh đầu ra (chuẩn **Cambridge English: Key — KET 6 / A2 Key**) được số hóa trọn vẹn từ 34 trang ảnh đề thi gốc, thiết kế theo chuẩn **UI/UX Pro Max** (Light Paper chống chói & Dark Focus cày đêm, WCAG 2.1 AA/AAA).

- **Live Demo (GitHub Pages):** https://hoangle2007.github.io/TADR/
- **Repository:** https://github.com/hoangle2007/TADR

## Nội dung bộ đề (`2 Đề • 4 Bài thi • 28 Phần • 160 Câu hỏi`)

| Đề | Bài thi | Số phần | Số câu |
|---|---|---:|---:|
| **Test 1** | Paper 1: Reading & Writing (`70 phút`) | 9 phần (Part 1 – Part 8) | 55 câu |
| **Test 1** | Paper 2: Listening (`30 phút`) | 5 phần (Part 1 – Part 5) | 25 câu |
| **Test 2** | Paper 1: Reading & Writing (`70 phút`) | 9 phần (Part 1 – Part 8) | 55 câu |
| **Test 2** | Paper 2: Listening (`30 phút`) | 5 phần (Part 1 – Part 5) | 25 câu |

## Tính năng nổi bật
- **Ôn tập từng phần (Practice-by-Part):** Tách chuẩn từng Part 1–8 Reading & Writing và Part 1–5 Listening, hỗ trợ kiểm tra tức thì, giải thích tiếng Việt chi tiết, từ vựng trọng tâm và tự phát hiện 14 câu có vết bút khoanh lệch đáp án chuẩn.
- **Thi thử bấm giờ y chang đề gốc (Full Mock Exam):** Đồng hồ đếm ngược, phiếu định vị OMR, nộp bài chấm điểm theo thang **Cambridge KET Band** (`Distinction / Merit / Pass / A1`) và phân tích từng phần.
- **Xem ảnh đề gốc trực tiếp (`I`):** Hộp thoại phóng to, tự động xoay thẳng các ảnh chụp ngang 90°.
- **Ôn câu sai & đánh dấu:** Tự động lưu tiến độ trên trình duyệt (`localStorage`), hỗ trợ xuất/nhập file sao lưu `.json`.
- **Phím tắt thông minh (IME-safe):** `A–H` / `1–4`, `←`/`→`, `F` (đánh dấu), `Enter` (kiểm tra), `H` (gợi ý), `I` (xem ảnh đề gốc), `?` (bảng phím tắt).

## Chạy cục bộ bằng Node.js

```bash
# Cài dependencies (lần đầu)
npm run install:web

# Build production
npm run build

# Chạy máy chủ Node.js cục bộ (mặc định http://localhost:3000/)
npm start
```

Hoặc trên Windows chỉ cần nhấp đúp `start-app.bat`.

