# Bilingual Daily: app luyện Anh–Nhật cá nhân

Người dùng là lập trình viên người Việt, đang tự học tiếng Anh (TOEIC 700+) và tiếng Nhật (N2+), mỗi ngày 30–60 phút. Luôn trả lời bằng tiếng Việt.

## Khi người dùng nhờ việc học hằng ngày
- **Lập kế hoạch tuần** ("lên kế hoạch tuần", "kế hoạch tuần sau"…): đọc `prompts/plan-week.md` và làm theo.
- **Tạo bài** ("tạo bài hôm nay", "tạo bài tiếng Nhật ngày mai"…): đọc `prompts/create-lesson.md` và làm theo.
- **Chấm bài** ("chấm bài hôm nay", "chấm bài viết"…): đọc `prompts/grade.md` và làm theo.
- **Tạo đề kiểm tra** ("tạo đề kiểm tra sau 30 ngày"): đọc `prompts/create-test.md` và làm theo.
- Sau khi sửa dữ liệu bài học hoặc đề: chạy `python tools/check.py`.

## Cấu trúc
- `server.py`: server local (thư viện chuẩn Python) phục vụ `app/` và lưu dữ liệu vào `data/`. Chạy bằng `start.bat`.
- `app/`: giao diện, ES modules không cần build (`js/main.js` là điểm vào).
- `data/curriculum.json`: lịch tuần, các phần học, chế độ 30/60 phút. Đây là nguồn duy nhất.
- `data/lessons/<YYYY-MM>/<YYYY-MM-DD>/lesson.json`: bài học. Bài làm và kết quả chấm nằm trong `submissions/` cùng folder.
- `data/plans/<YYYY-MM-DD thứ Hai>.json`: kế hoạch 7 ngày (EN + JA). `create-lesson` bám theo file này nếu có.
- `data/tests/<id>/test-<lang>.json`: đề kiểm tra. Kết quả làm bài ở `result-<lang>.json`.
- `data/progress.json`, `data/cards.json`: tiến độ và thẻ từ, do app ghi.
- `data/error-notebook.md`: sổ lỗi, do bước chấm bài ghi.
- `prompts/`: hướng dẫn cho AI. `docs/`: tài liệu cho người dùng. `tools/check.py`: kiểm tra định dạng.
