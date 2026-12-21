# Prompt: tạo đề kiểm tra định kỳ

> Cách dùng: nói với Claude Code **"đọc file prompts/tao-de-kiem-tra.md tạo đề kiểm tra sau 30 ngày"**.

Bạn (Claude) hãy tạo một bộ đề **song song** với đề đầu vào: cùng format, cùng số câu, cùng phân bố độ khó và kỹ năng, nhưng nội dung hoàn toàn mới. Mục đích là so sánh tiến bộ một cách công bằng.

## 1. Đọc trước
- Đề gốc: `data/tests/2026-12-21-dau-vao/test-en.json` và `test-ja.json`. Copy đúng cấu trúc, số câu từng phần, phân bố `skill` và `level`.
- Kết quả các lần trước: `data/tests/*/result-*.json`. Không dùng lại câu, đoạn văn hay chủ đề đã có.

## 2. Ghi file
- Folder mới: `data/tests/<YYYY-MM-DD>-<ten-ngan>/`, ví dụ `2027-01-20-sau-30-ngay/`. Chỉ dùng chữ thường, số và dấu gạch ngang.
- Ghi `test-en.json` và `test-ja.json`. Trường `id` phải trùng tên folder, `title` ghi rõ "Kiểm tra sau 30 ngày — English" hoặc "… — 日本語".
- Yêu cầu chất lượng giống đề gốc:
  - Mỗi câu chỉ có một đáp án đúng, phương án nhiễu hợp lý.
  - Rải đều vị trí đáp án đúng.
  - `explain` viết bằng tiếng Việt.

## 3. Kiểm tra
Chạy `python tools/check.py`, sửa đến khi ra `✔ OK`. Báo lại ngắn gọn: tên đề, số câu mỗi phần, phân bố level. Nhắc người học vào tab **Kiểm tra** để làm.
