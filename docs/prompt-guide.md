# Hướng dẫn nói với AI: tạo bài, chấm bài, tạo đề

Mọi việc làm qua **Claude Code trong VS Code**, mở tại thư mục dự án. Không cần API key.
Dự án có `CLAUDE.md`, nên câu nói gọn bằng tiếng Việt là đủ. Claude tự đọc đúng file trong `prompts/`.

| Việc | Nói | File hướng dẫn | Lệnh tắt |
|---|---|---|---|
| Lập kế hoạch tuần (CN hoặc sáng T2) | `lên kế hoạch tuần` | `prompts/plan-week.md` | `/plan-week` |
| Tạo bài | `tạo bài hôm nay` | `prompts/create-lesson.md` | `/create-lesson` |
| Chấm bài | `chấm bài hôm nay` | `prompts/grade.md` | `/grade` |
| Tạo đề kiểm tra | `tạo đề kiểm tra sau 30 ngày` | `prompts/create-test.md` | `/create-test` |

Nếu Claude không tự hiểu, nói rõ tên file: `đọc file prompts/create-lesson.md tạo bài học hôm nay`.

**Nhịp mỗi tuần:** Chủ nhật hoặc sáng thứ Hai nói `lên kế hoạch tuần` để có dàn ý 7 ngày (tình huống, ngữ pháp, từ vựng, dạng bài, không lặp; xem ở tab **Tiến độ**). Mỗi ngày (hoặc tối hôm trước) nói `tạo bài hôm nay`: bài bám đúng kế hoạch, cộng thêm lỗi mới trong sổ lỗi. Không nên tạo sẵn cả 14 bài một lần, vì như vậy bài sau không bám được lỗi của bài trước.

---

## 1. Tạo bài

### Ví dụ hay dùng

| Muốn | Nói |
|---|---|
| Bài hôm nay (mặc định tạo cả EN và JA, cùng chủ đề) | `tạo bài hôm nay` |
| Chỉ một ngôn ngữ | `tạo bài tiếng Nhật hôm nay` |
| Tạo trước bài ngày mai | `tạo bài ngày mai` |
| Đổi chủ đề | `tạo bài ngày mai, chủ đề: phỏng vấn xin việc Senior Backend` |
| Tăng độ khó | `tạo bài tiếng Nhật hôm nay, khó hơn, bài đọc là 論説文` |
| Luyện đúng điểm yếu | `tạo bài hôm nay, tập trung: mạo từ a/the và câu điều kiện` |
| Làm lại bài | `tạo lại bài tiếng Anh hôm nay (ghi đè), chủ đề khác` |
| Dùng tài liệu riêng | `tạo bài hôm nay dùng tài liệu data/materials/article.md` |

AI tự đọc thêm 3 nguồn sau, nên bài sau sẽ sát với bạn hơn:
- `data/error-notebook.md`: lỗi bạn hay mắc.
- `data/progress.json`: phần nào bạn làm đúng dưới 60%.
- `data/cards.json`: không ra lại từ đã có.

### Dựng bài từ tài liệu thật
1. Lưu bài báo, spec, biên bản họp hoặc transcript thành `.md`/`.txt` trong `data/materials/`.
2. Nói: `tạo bài hôm nay dùng tài liệu data/materials/<tên file>`.

> ⚠ Không đưa tài liệu mật của công ty hay khách hàng vào nếu chính sách công ty không cho phép gửi cho AI.

### Viết yêu cầu sao cho tốt

| Chưa tốt | Tốt hơn |
|---|---|
| "bài khó" | "bài đọc 2 đoạn ~350 từ, có 2 câu suy luận, từ vựng TOEIC 900" |
| "về công việc" | "chủ đề: báo trễ deadline với khách Nhật, xin lỗi và đề xuất lịch mới" |
| "luyện ngữ pháp" | "drill tập trung: 〜ざるを得ない, 〜にもかかわらず, 〜とはいえ" |

---

## 2. Chấm bài

1. Trong app, làm phần **Viết**, **Nói** (gõ lại ý đã nói) và **Dịch chéo**. Bài tự lưu vào `submissions/` của ngày đó.
2. Nói với Claude Code: `chấm bài hôm nay`.
3. Trong app bấm **↻ Xem kết quả chấm**.

Kết quả gồm điểm /10, mức tương đương, bảng lỗi, bản viết lại, mẫu câu nên học và lỗi cần chú ý nhất. Lỗi được ghi vào `data/error-notebook.md`.

Câu hỏi tiếp theo, cứ nói trong cùng khung chat:
- "giải thích kỹ hơn lỗi số 2"
- "cho tôi 5 câu luyện đúng lỗi mạo từ"
- "viết lại bài theo giọng thân mật hơn, gửi đồng nghiệp"

---

## 3. Kiểm tra định kỳ
- **Ngày 0:** đề đầu vào đã có sẵn ở tab **Kiểm tra**.
- **Ngày 30:** nói `tạo đề kiểm tra sau 30 ngày`. AI tạo đề song song: cùng format, cùng độ khó, nội dung mới.
- Tab Kiểm tra có bảng **Tiến bộ theo kỹ năng** để so sánh các lần làm.

---

## 4. Prompt tự do

| Mục đích | Nói |
|---|---|
| Roleplay | "Đóng vai khách hàng Nhật khó tính, tôi là BrSE báo trễ deadline. Nói tiếng Nhật, mỗi lượt 1–2 câu, cuối buổi chấm 敬語 của tôi." |
| Ôn lỗi | "Đọc error-notebook, cho tôi 10 câu luyện đúng 3 lỗi tôi hay mắc nhất." |
| Xem tiến bộ | "Đọc progress.json và kết quả kiểm tra, tôi tiến bộ ở đâu, còn yếu ở đâu?" |

---

## 5. Đổi cách app và AI làm việc

| Muốn đổi | Sửa file |
|---|---|
| Lịch tuần, chủ đề, thời lượng từng phần, chế độ 30/60 | `data/curriculum.json` |
| Độ dài bài, số câu, độ khó, cách dịch | `prompts/create-lesson.md` |
| Tiêu chí chấm, format kết quả | `prompts/grade.md` |
| Format đề kiểm tra | `prompts/create-test.md` |

Sửa bằng tiếng Việt, không cần biết code. Sau khi sửa dữ liệu bài học, chạy `python tools/check.py` để kiểm tra.
